import { useEffect, useState } from "react";
import { MessageCircle, Send, Trash2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { formatRelativeTime } from "@/lib/slug";
import { toast } from "sonner";

type CommentRow = { id: string; user_id: string; content: string; created_at: string };
type ProfileRow = { id: string; display_name: string | null; avatar_url: string | null };

const MAX = 2000;

export function CommentSection({
  novelId,
  chapterId,
}: {
  novelId: string;
  chapterId?: string;
}) {
  const { user, isAdmin } = useAuth();
  const [items, setItems] = useState<CommentRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, ProfileRow>>({});
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  async function load() {
    setLoading(true);
    let q = supabase
      .from("comments")
      .select("id,user_id,content,created_at")
      .eq("novel_id", novelId)
      .order("created_at", { ascending: false })
      .limit(100);
    q = chapterId ? q.eq("chapter_id", chapterId) : q.is("chapter_id", null);

    const { data, error } = await q;
    if (error) {
      setLoading(false);
      return;
    }

    const rows = (data ?? []) as CommentRow[];
    setItems(rows);

    const ids = Array.from(new Set(rows.map((r) => r.user_id)));
    if (ids.length) {
      const { data: pr } = await supabase
        .from("profiles")
        .select("id,display_name,avatar_url")
        .in("id", ids);
      setProfiles(Object.fromEntries((pr ?? []).map((p) => [p.id, p as ProfileRow])));
    }
    setLoading(false);
  }

  useEffect(() => {
    load();

    const channel = supabase
      .channel(`comments-${novelId}-${chapterId ?? "root"}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "comments",
          filter: `novel_id=eq.${novelId}`,
        },
        () => {
          load();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [novelId, chapterId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast.error("Vui lòng đăng nhập để bình luận");
      return;
    }
    const content = text.trim();
    if (!content) return;
    if (content.length > MAX) {
      toast.error(`Bình luận tối đa ${MAX} ký tự`);
      return;
    }

    setPosting(true);
    const { error } = await supabase.from("comments").insert({
      novel_id: novelId,
      chapter_id: chapterId ?? null,
      user_id: user.id,
      content,
    });
    setPosting(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    setText("");
    load();
  }

  async function remove(id: string) {
    if (!confirm("Bạn muốn xoá bình luận này?")) return;
    if (!user) return;

    const { data, error } = await supabase.from("comments").delete().eq("id", id).select("id");
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data || data.length === 0) {
      toast.error("Bạn không có quyền xoá bình luận này");
      return;
    }
    setItems((arr) => arr.filter((x) => x.id !== id));
    toast.success("Đã xoá bình luận");
  }

  return (
    <section className="mt-10" aria-label="Bình luận độc giả">
      <header className="mb-4 flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-bold">
          Bình luận {chapterId ? "chương này" : "truyện"} ({items.length})
        </h2>
      </header>

      {user ? (
        <form
          onSubmit={submit}
          className="rounded-2xl border border-border bg-card/70 p-4 backdrop-blur"
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX))}
            rows={3}
            placeholder="Chia sẻ cảm nhận của bạn về tình tiết truyện..."
            className="w-full resize-y rounded-xl border border-border bg-background/70 px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary/60"
            maxLength={MAX}
          />
          <div className="mt-2.5 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {text.length}/{MAX} ký tự
            </span>
            <button
              type="submit"
              disabled={posting || !text.trim()}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-brand px-4 py-2 text-xs font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
              {posting ? "Đang gửi..." : "Gửi bình luận"}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card/40 p-4 text-sm text-muted-foreground">
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Đăng nhập
          </Link>{" "}
          để cùng thảo luận tình tiết truyện với các đạo hữu khác.
        </div>
      )}

      <ul className="mt-5 space-y-3">
        {loading && (
          <li className="rounded-xl border border-border bg-card/30 p-4 text-sm text-muted-foreground">
            Đang tải bình luận...
          </li>
        )}
        {!loading && items.length === 0 && (
          <li className="rounded-xl border border-dashed border-border bg-card/20 p-6 text-center text-sm text-muted-foreground">
            Chưa có bình luận nào. Hãy là người đầu tiên để lại cảm nhận!
          </li>
        )}
        {items.map((c) => {
          const p = profiles[c.user_id];
          const name = p?.display_name || "Đạo hữu ẩn danh";
          const canDelete = Boolean(user && (user.id === c.user_id || isAdmin));

          return (
            <li key={c.id} className="rounded-xl border border-border bg-card/50 p-4">
              <div className="flex items-start gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-secondary text-xs font-bold text-primary">
                  {p?.avatar_url ? (
                    <img
                      src={p.avatar_url}
                      alt={name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    name.slice(0, 1).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm">
                      <span className="font-semibold text-foreground">{name}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {formatRelativeTime(c.created_at)}
                      </span>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => remove(c.id)}
                        className="text-muted-foreground transition hover:text-destructive"
                        aria-label="Xoá bình luận"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap break-words text-foreground/90">
                    {c.content}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

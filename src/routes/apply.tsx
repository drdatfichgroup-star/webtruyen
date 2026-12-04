import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Feather, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { SITE_NAME } from "@/lib/seo";

export const Route = createFileRoute("/apply")({
  head: () => ({
    meta: [
      { title: `Đăng Ký Tác Giả & Dịch Giả — ${SITE_NAME}` },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ApplyContributorPage,
});

function ApplyContributorPage() {
  const { user, loading, isContributor } = useAuth();
  const [penName, setPenName] = useState("");
  const [reason, setReason] = useState("");
  const [sampleLink, setSampleLink] = useState("");
  const [existing, setExisting] = useState<any>(null);
  const [fetching, setFetching] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) {
      setFetching(false);
      return;
    }
    supabase
      .from("contributor_applications")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setExisting(data);
          setPenName(data.pen_name);
          setReason(data.reason);
          setSampleLink(data.sample_link || "");
        }
        setFetching(false);
      });
  }, [user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!penName.trim() || !reason.trim()) {
      toast.error("Vui lòng nhập đầy đủ Bút danh và Giới thiệu");
      return;
    }

    setSubmitting(true);
    try {
      if (existing && existing.status === "pending") {
        const { error } = await supabase
          .from("contributor_applications")
          .update({
            pen_name: penName.trim(),
            reason: reason.trim(),
            sample_link: sampleLink.trim() || null,
          })
          .eq("id", existing.id);
        if (error) throw error;
        toast.success("Đã cập nhật đơn đăng ký Tác giả!");
      } else {
        const { data, error } = await supabase
          .from("contributor_applications")
          .insert({
            user_id: user.id,
            pen_name: penName.trim(),
            reason: reason.trim(),
            sample_link: sampleLink.trim() || null,
          })
          .select("*")
          .single();
        if (error) throw error;
        setExisting(data);
        toast.success("Đã gửi đơn đăng ký Tác giả thành công!");
      }
    } catch (err: any) {
      toast.error(err.message || "Không thể gửi đơn");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-3xl border border-border bg-card/80 p-6 shadow-xl sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
            <Feather className="h-3.5 w-3.5" /> Cộng Đồng Sáng Tác & Dịch Thuật
          </span>
          <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
            Đăng Ký Quyền Tác Giả / Dịch Giả
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Khi được duyệt, bạn sẽ mở khoá toàn bộ công cụ đăng truyện chữ, quản lý quyển/chương và
            tải ảnh bìa lên máy chủ lưu trữ của {SITE_NAME}.
          </p>

          {loading || fetching ? (
            <p className="mt-8 text-sm text-muted-foreground">Đang tải thông tin...</p>
          ) : !user ? (
            <div className="mt-8 rounded-2xl border border-dashed border-border p-6 text-center">
              <p className="text-sm">Bạn cần đăng nhập tài khoản trước khi đăng ký bút danh.</p>
              <Link
                to="/login"
                className="mt-4 inline-flex rounded-full bg-gradient-brand px-5 py-2.5 text-xs font-bold text-primary-foreground"
              >
                Đăng nhập ngay
              </Link>
            </div>
          ) : isContributor ? (
            <div className="mt-8 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6">
              <p className="flex items-center gap-2 font-bold text-emerald-300">
                <CheckCircle2 className="h-5 w-5" /> Tài khoản của bạn đã có quyền Tác giả!
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Bạn có thể truy cập Studio ngay bây giờ để tạo truyện mới và đăng tải các chương.
              </p>
              <Link
                to="/admin"
                className="mt-4 inline-flex rounded-full bg-gradient-brand px-5 py-2.5 text-xs font-bold text-primary-foreground"
              >
                Mở Studio Đăng Truyện →
              </Link>
            </div>
          ) : (
            <>
              {existing && (
                <div className="mt-6 rounded-2xl border border-border bg-background/60 p-4 text-xs">
                  {existing.status === "pending" && (
                    <p className="flex items-center gap-2 font-semibold text-amber-300">
                      <Clock className="h-4 w-4" /> Đơn đăng ký của bạn đang chờ Quản trị viên xét
                      duyệt. Bạn vẫn có thể cập nhật thông tin bên dưới.
                    </p>
                  )}
                  {existing.status === "rejected" && (
                    <p className="flex items-center gap-2 font-semibold text-destructive">
                      <XCircle className="h-4 w-4" /> Đơn đăng ký trước đó chưa được duyệt. Vui lòng
                      liên hệ Ban quản trị nếu cần hỗ trợ.
                    </p>
                  )}
                </div>
              )}

              {(!existing || existing.status === "pending") && (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                      Bút danh hoặc Tên nhóm dịch *
                    </label>
                    <input
                      required
                      value={penName}
                      onChange={(e) => setPenName(e.target.value)}
                      placeholder="VD: Mặc Vũ Giang Nam / Nhóm Dịch Tinh Vân"
                      className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                      Giới thiệu định hướng sáng tác / dịch thuật *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Chia sẻ thể loại truyện bạn dự định đăng (Tiên Hiệp, Ngôn Tình, Đô Thị...) và kinh nghiệm của bạn..."
                      className="w-full rounded-xl border border-border bg-input p-3.5 text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                      Liên kết tác phẩm mẫu (nếu có)
                    </label>
                    <input
                      type="url"
                      value={sampleLink}
                      onChange={(e) => setSampleLink(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-bold text-primary-foreground shadow-glow disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    {submitting
                      ? "Đang gửi..."
                      : existing
                        ? "Cập Nhật Đơn Đăng Ký"
                        : "Gửi Đơn Đăng Ký"}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

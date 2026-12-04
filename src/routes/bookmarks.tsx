import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BookMarked, BookOpen, History, Trash2 } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { NovelCard } from "@/components/NovelCard";
import { NovelCover } from "@/components/NovelCover";
import { useAuth } from "@/lib/auth";
import { fetchNovels, useNovels } from "@/lib/novels-store";
import { useBookmarks, useReadingHistory } from "@/lib/reader-store";
import { SITE_NAME } from "@/lib/seo";
import { buildSlugId, formatRelativeTime } from "@/lib/slug";

export const Route = createFileRoute("/bookmarks")({
  loader: async () => {
    const initialNovels = await fetchNovels();
    return { initialNovels };
  },
  head: () => ({
    meta: [
      { title: `Tủ Truyện & Lịch Sử Đọc — ${SITE_NAME}` },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: BookmarksPage,
});

function BookmarksPage() {
  const { initialNovels } = Route.useLoaderData();
  const novels = useNovels(initialNovels);
  const { user } = useAuth();
  const { bookmarkIds } = useBookmarks(user?.id);
  const { history, removeHistoryItem } = useReadingHistory(user?.id);
  const [tab, setTab] = useState<"history" | "saved">("history");

  const savedNovels = novels.filter((n) => bookmarkIds.includes(n.id));

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Tủ Truyện Cá Nhân
            </h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              {user
                ? "Tủ truyện và tiến độ đọc của bạn đang được tự động đồng bộ trên đám mây."
                : "Đang lưu tạm trên trình duyệt này — đăng nhập để đồng bộ xuyên suốt mọi thiết bị."}
            </p>
          </div>

          <div className="inline-flex rounded-2xl border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setTab("history")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === "history"
                  ? "bg-gradient-brand text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <History className="h-3.5 w-3.5" /> Lịch sử đọc ({history.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("saved")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === "saved"
                  ? "bg-gradient-brand text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" /> Đã đánh dấu ({savedNovels.length})
            </button>
          </div>
        </div>

        {tab === "history" ? (
          history.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
              <p className="font-semibold">Bạn chưa đọc chương truyện nào gần đây</p>
              <Link
                to="/latest"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-brand px-5 py-2 text-xs font-bold text-primary-foreground"
              >
                <BookOpen className="h-3.5 w-3.5" /> Khám phá truyện mới
              </Link>
            </div>
          ) : (
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {history.map((item) => (
                <div
                  key={item.novelId}
                  className="flex items-center gap-4 rounded-2xl border border-border bg-card/70 p-4"
                >
                  <Link
                    to="/novel/$novelId"
                    params={{ novelId: buildSlugId(item.novelTitle, item.novelId) }}
                    className="aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-xl bg-secondary"
                  >
                    <NovelCover url={item.coverUrl} title={item.novelTitle} />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      to="/novel/$novelId"
                      params={{ novelId: buildSlugId(item.novelTitle, item.novelId) }}
                      className="line-clamp-1 font-bold text-foreground hover:text-primary"
                    >
                      {item.novelTitle}
                    </Link>
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                      Đang dừng ở:{" "}
                      <strong className="text-foreground">
                        Chương {item.chapterNumber} — {item.chapterTitle}
                      </strong>
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Đọc lúc {formatRelativeTime(item.updatedAt)}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <Link
                        to="/read/$novelId/$chapterId"
                        params={{
                          novelId: buildSlugId(item.novelTitle, item.novelId),
                          chapterId: buildSlugId(item.chapterTitle, item.chapterId),
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary/20 px-3.5 py-1.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-primary-foreground"
                      >
                        <BookOpen className="h-3.5 w-3.5" /> Đọc tiếp
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeHistoryItem(item.novelId)}
                        title="Xoá khỏi lịch sử"
                        className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : savedNovels.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
            <p className="font-semibold">Tủ truyện đánh dấu đang trống</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Bấm nút "Lưu Tủ Truyện" ở trang thông tin truyện để theo dõi chương mới nhanh nhất.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
            {savedNovels.map((novel) => (
              <NovelCard key={novel.id} novel={novel} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

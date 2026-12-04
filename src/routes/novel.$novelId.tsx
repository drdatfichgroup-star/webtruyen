import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Clock,
  Edit3,
  Eye,
  Feather,
  ListOrdered,
  Search,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { NovelCover } from "@/components/NovelCover";
import { RatingWidget } from "@/components/RatingWidget";
import { CommentSection } from "@/components/CommentSection";
import { fetchNovelWithChapters } from "@/lib/novels-store";
import { useAuth } from "@/lib/auth";
import { useBookmarks, useReadingHistory } from "@/lib/reader-store";
import { renderMarkdown, stripMarkdown } from "@/lib/markdown";
import { NOVEL_STATUS_LABELS, SITE_NAME } from "@/lib/seo";
import {
  buildSlugId,
  extractId,
  formatCompactNumber,
  formatRelativeTime,
  slugify,
} from "@/lib/slug";

export const Route = createFileRoute("/novel/$novelId")({
  loader: async ({ params }) => {
    const id = extractId(params.novelId);
    return await fetchNovelWithChapters(id);
  },
  head: ({ loaderData }) => {
    const novel = loaderData?.novel;
    if (!novel) {
      return { meta: [{ title: `Không tìm thấy truyện — ${SITE_NAME}` }] };
    }
    const desc = stripMarkdown(novel.synopsis).slice(0, 160);
    return {
      meta: [
        { title: `${novel.title} — ${novel.author} | ${SITE_NAME}` },
        { name: "description", content: desc },
        { property: "og:title", content: `${novel.title} — ${SITE_NAME}` },
        { property: "og:description", content: desc },
      ],
    };
  },
  component: NovelDetailPage,
});

function NovelDetailPage() {
  const { novel, chapters } = Route.useLoaderData();
  const { user, isAdmin } = useAuth();
  const { isBookmarked, toggleBookmark } = useBookmarks(user?.id);
  const { getNovelProgress } = useReadingHistory(user?.id);

  const [chapterQuery, setChapterQuery] = useState("");
  const [reverseOrder, setReverseOrder] = useState(false);

  const filteredChapters = useMemo(() => {
    const q = chapterQuery.trim().toLowerCase();
    const base = q
      ? chapters.filter(
          (ch) =>
            String(ch.chapterNumber).includes(q) ||
            ch.title.toLowerCase().includes(q) ||
            ch.volumeTitle.toLowerCase().includes(q),
        )
      : [...chapters];

    return reverseOrder ? base.reverse() : base;
  }, [chapters, chapterQuery, reverseOrder]);

  if (!novel) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="text-2xl font-extrabold">Không tìm thấy bộ truyện này</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Truyện có thể đã bị gỡ hoặc đường dẫn không chính xác.
          </p>
          <Link
            to="/latest"
            className="mt-6 inline-flex rounded-full bg-gradient-brand px-5 py-2.5 text-xs font-bold text-primary-foreground"
          >
            Quay lại Kho Truyện
          </Link>
        </main>
      </div>
    );
  }

  const novelSlug = buildSlugId(novel.title, novel.id);
  const firstChapter = chapters[0] ?? null;
  const savedProgress = getNovelProgress(novel.id);
  const savedBookmarked = isBookmarked(novel.id);
  const canEdit = Boolean(user && (isAdmin || novel.createdBy === user.id));

  async function handleBookmark() {
    const added = await toggleBookmark(novel!.id);
    toast.success(added ? "Đã thêm vào Tủ truyện" : "Đã bỏ lưu khỏi Tủ truyện");
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* Top Hero Card */}
        <section className="rounded-3xl border border-border bg-card/75 p-6 shadow-xl sm:p-8">
          <div className="grid gap-8 md:grid-cols-12">
            {/* Cover */}
            <div className="mx-auto w-48 sm:w-56 md:col-span-4 lg:col-span-3 md:w-full">
              <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-border shadow-xl">
                <NovelCover url={novel.coverUrl} title={novel.title} author={novel.author} />
              </div>
            </div>

            {/* Info */}
            <div className="flex flex-col justify-between space-y-5 md:col-span-8 lg:col-span-9">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      novel.status === "completed"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-primary/20 text-primary"
                    }`}
                  >
                    {NOVEL_STATUS_LABELS[novel.status] || "Đang ra"}
                  </span>
                  {novel.genres.map((g) => (
                    <Link
                      key={g}
                      to="/genre/$slug"
                      params={{ slug: slugify(g) }}
                      className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground transition hover:border-primary hover:text-primary"
                    >
                      {g}
                    </Link>
                  ))}
                </div>

                <h1 className="font-serif text-2xl leading-snug font-extrabold text-foreground sm:text-4xl">
                  {novel.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-4 w-4 text-primary" />
                    Tác giả: <strong className="text-foreground">{novel.author}</strong>
                  </span>
                  {novel.translator && (
                    <span className="inline-flex items-center gap-1.5">
                      <Feather className="h-4 w-4 text-accent" />
                      Dịch/Biên tập:{" "}
                      <strong className="text-foreground">{novel.translator}</strong>
                    </span>
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border/70 bg-background/50 p-3.5 sm:max-w-lg">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Số chương</p>
                    <p className="mt-0.5 text-base font-extrabold text-foreground">
                      {chapters.length || novel.chapterCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Tổng số chữ</p>
                    <p className="mt-0.5 text-base font-extrabold text-foreground">
                      {formatCompactNumber(novel.wordCount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Lượt đọc</p>
                    <p className="mt-0.5 flex items-center gap-1 text-base font-extrabold text-foreground">
                      <Eye className="h-4 w-4 text-amber-400" />
                      {formatCompactNumber(novel.views)}
                    </p>
                  </div>
                </div>

                <div className="pt-1">
                  <RatingWidget novelId={novel.id} />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {firstChapter ? (
                  <Link
                    to="/read/$novelId/$chapterId"
                    params={{
                      novelId: novelSlug,
                      chapterId: buildSlugId(firstChapter.title, firstChapter.id),
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-bold text-primary-foreground shadow-glow transition hover:scale-[1.02]"
                  >
                    <BookOpen className="h-4 w-4" /> Đọc Từ Đầu
                  </Link>
                ) : (
                  <span className="rounded-full border border-border bg-secondary px-5 py-2.5 text-xs font-semibold text-muted-foreground">
                    Truyện đang chờ đăng chương đầu tiên
                  </span>
                )}

                {savedProgress && (
                  <Link
                    to="/read/$novelId/$chapterId"
                    params={{
                      novelId: novelSlug,
                      chapterId: buildSlugId(savedProgress.chapterTitle, savedProgress.chapterId),
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-primary/50 bg-primary/15 px-5 py-3 text-sm font-bold text-primary transition hover:bg-primary/25"
                  >
                    Đọc tiếp Chương {savedProgress.chapterNumber}
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleBookmark}
                  className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold transition ${
                    savedBookmarked
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                      : "border-border bg-background/70 text-foreground hover:border-primary/40"
                  }`}
                >
                  {savedBookmarked ? (
                    <>
                      <BookmarkCheck className="h-4 w-4" /> Đã Lưu Tủ Truyện
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" /> Lưu Tủ Truyện
                    </>
                  )}
                </button>

                {canEdit && (
                  <Link
                    to="/admin"
                    search={{ novelId: novel.id }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-4 py-3 text-xs font-semibold hover:border-primary"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Quản lý / Thêm chương
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Synopsis */}
        <section className="mt-8 rounded-3xl border border-border bg-card/60 p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight">Giới Thiệu / Văn Án</h2>
          <div
            className="md-content mt-4 text-sm text-foreground/90 sm:text-base"
            dangerouslySetInnerHTML={{
              __html: renderMarkdown(novel.synopsis || "Chưa có văn án giới thiệu."),
            }}
          />
          {novel.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border/60 pt-4">
              {novel.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-secondary px-2.5 py-1 text-xs text-muted-foreground"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </section>

        {/* Chapter Table of Contents */}
        <section className="mt-8 rounded-3xl border border-border bg-card/60 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
              <ListOrdered className="h-5 w-5 text-primary" /> Danh Sách Chương ({chapters.length})
            </h2>

            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-full border border-border bg-background px-3 py-1.5">
                <Search className="h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="search"
                  value={chapterQuery}
                  onChange={(e) => setChapterQuery(e.target.value)}
                  placeholder="Tìm số hoặc tên chương..."
                  className="w-40 bg-transparent px-2 text-xs outline-none sm:w-52"
                />
              </div>
              <button
                type="button"
                onClick={() => setReverseOrder((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-semibold hover:border-primary"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                {reverseOrder ? "Mới → Cũ" : "Cũ → Mới"}
              </button>
            </div>
          </div>

          {filteredChapters.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Chưa có chương nào phù hợp.
            </div>
          ) : (
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {filteredChapters.map((ch) => {
                const isLastRead = savedProgress?.chapterId === ch.id;
                return (
                  <Link
                    key={ch.id}
                    to="/read/$novelId/$chapterId"
                    params={{
                      novelId: novelSlug,
                      chapterId: buildSlugId(ch.title, ch.id),
                    }}
                    className={`group flex items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                      isLastRead
                        ? "border-primary/60 bg-primary/10"
                        : "border-border/70 bg-background/50 hover:border-primary/45 hover:bg-background"
                    }`}
                  >
                    <div className="min-w-0">
                      {ch.volumeTitle && (
                        <p className="truncate text-[10px] font-semibold text-muted-foreground uppercase">
                          {ch.volumeTitle}
                        </p>
                      )}
                      <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                        Chương {ch.chapterNumber}: {ch.title}
                      </p>
                    </div>
                    <div className="shrink-0 text-right text-[11px] text-muted-foreground">
                      <p>{ch.wordCount} chữ</p>
                      <p className="inline-flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" />
                        {formatRelativeTime(ch.createdAt)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Comments */}
        <CommentSection novelId={novel.id} />
      </main>
    </div>
  );
}

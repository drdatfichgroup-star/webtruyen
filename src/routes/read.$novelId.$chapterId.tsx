import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Home,
  List,
  Minus,
  Plus,
  Settings2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { CommentSection } from "@/components/CommentSection";
import { fetchChapterReaderData, incrementChapterViewOnce } from "@/lib/novels-store";
import { useAuth } from "@/lib/auth";
import {
  recordReadingProgress,
  useBookmarks,
  useReaderSettings,
  type ReaderFont,
  type ReaderTheme,
  type ReaderWidth,
} from "@/lib/reader-store";
import { buildBreadcrumbJsonLd, buildPageHead, SITE_NAME, SITE_URL } from "@/lib/seo";
import { buildSlugId, extractId, formatRelativeTime } from "@/lib/slug";

export const Route = createFileRoute("/read/$novelId/$chapterId")({
  loader: async ({ params }) => {
    const nId = extractId(params.novelId);
    const cId = extractId(params.chapterId);
    return await fetchChapterReaderData(nId, cId);
  },
  head: ({ loaderData }) => {
    const novel = loaderData?.novel;
    const chapter = loaderData?.chapter;
    if (!novel || !chapter) {
      return buildPageHead({
        title: `Đọc truyện — ${SITE_NAME}`,
        description: "Không tìm thấy chương truyện yêu cầu.",
        path: "/latest",
        noindex: true,
      });
    }

    const novelSlug = buildSlugId(novel.title, novel.id);
    const chapterSlug = buildSlugId(chapter.title, chapter.id);
    const canonicalPath = `/read/${novelSlug}/${chapterSlug}`;
    const prevPath = loaderData.prevChapter
      ? `/read/${novelSlug}/${buildSlugId(loaderData.prevChapter.title, loaderData.prevChapter.id)}`
      : null;
    const nextPath = loaderData.nextChapter
      ? `/read/${novelSlug}/${buildSlugId(loaderData.nextChapter.title, loaderData.nextChapter.id)}`
      : null;

    const snippet = (chapter.content || "").replace(/\s+/g, " ").trim().slice(0, 125);
    const description = snippet
      ? `${novel.title} - Chương ${chapter.chapterNumber}: ${chapter.title}. ${snippet}...`
      : `Đọc ${novel.title} Chương ${chapter.chapterNumber}: ${chapter.title} (Tác giả: ${novel.author}) miễn phí tại ${SITE_NAME}.`;

    const chapterJsonLd = {
      "@context": "https://schema.org",
      "@type": "Chapter",
      name: `Chương ${chapter.chapterNumber}: ${chapter.title}`,
      position: chapter.chapterNumber,
      url: `${SITE_URL}${canonicalPath}`,
      inLanguage: "vi-VN",
      wordCount: chapter.wordCount,
      datePublished: chapter.createdAt,
      dateModified: chapter.updatedAt || chapter.createdAt,
      author: {
        "@type": "Person",
        name: novel.author,
      },
      isPartOf: {
        "@type": "Book",
        name: novel.title,
        url: `${SITE_URL}/novel/${novelSlug}`,
      },
    };

    const breadcrumbLd = buildBreadcrumbJsonLd([
      { name: "Trang chủ", path: "/" },
      { name: novel.title, path: `/novel/${novelSlug}` },
      { name: `Chương ${chapter.chapterNumber}: ${chapter.title}`, path: canonicalPath },
    ]);

    return buildPageHead({
      title: `${novel.title} - Chương ${chapter.chapterNumber}: ${chapter.title} | ${SITE_NAME}`,
      description,
      path: canonicalPath,
      ogType: "article",
      image: novel.coverUrl || undefined,
      imageAlt: `${novel.title} - Chương ${chapter.chapterNumber}: ${chapter.title}`,
      author: novel.author,
      publishedTime: chapter.createdAt,
      modifiedTime: chapter.updatedAt || chapter.createdAt,
      prevPath,
      nextPath,
      keywords: [
        novel.title,
        `${novel.title} chương ${chapter.chapterNumber}`,
        chapter.title,
        novel.author,
      ],
      jsonLd: [chapterJsonLd, breadcrumbLd],
    });
  },
  component: ChapterReaderPage,
});

const THEME_OPTIONS: Array<{ id: ReaderTheme; label: string; swatch: string }> = [
  { id: "sepia", label: "Vàng Cổ Điển", swatch: "#f5ecd7" },
  { id: "light", label: "Trắng Sáng", swatch: "#fafafa" },
  { id: "mint", label: "Xanh Dịu Mắt", swatch: "#e6f2e8" },
  { id: "dark", label: "Đêm Mực", swatch: "#161922" },
  { id: "oled", label: "Đen Tuyệt Đối", swatch: "#070709" },
];

const FONT_OPTIONS: Array<{ id: ReaderFont; label: string }> = [
  { id: "serif", label: "Lora (Sách in)" },
  { id: "literary", label: "Merriweather" },
  { id: "sans", label: "Hiện đại (Sans)" },
  { id: "mono", label: "Đơn cách (Mono)" },
];

const WIDTH_CLASS: Record<ReaderWidth, string> = {
  narrow: "max-w-2xl",
  medium: "max-w-3xl",
  wide: "max-w-5xl",
};

function ChapterReaderPage() {
  const { novel, chapter, chapters, prevChapter, nextChapter } = Route.useLoaderData();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { settings, updateSettings } = useReaderSettings();
  const { isBookmarked, toggleBookmark } = useBookmarks(user?.id);

  const [showSettings, setShowSettings] = useState(false);
  const [showToc, setShowToc] = useState(false);

  const novelSlug = novel ? buildSlugId(novel.title, novel.id) : "";

  useEffect(() => {
    if (!novel || !chapter) return;
    incrementChapterViewOnce(chapter.id);
    recordReadingProgress(
      {
        novelId: novel.id,
        novelTitle: novel.title,
        coverUrl: novel.coverUrl,
        chapterId: chapter.id,
        chapterNumber: chapter.chapterNumber,
        chapterTitle: chapter.title,
        scrollPercent: 0,
      },
      user?.id,
    );
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [novel?.id, chapter?.id, user?.id]);

  useEffect(() => {
    if (!novel) return;
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft" && prevChapter) {
        navigate({
          to: "/read/$novelId/$chapterId",
          params: {
            novelId: novelSlug,
            chapterId: buildSlugId(prevChapter.title, prevChapter.id),
          },
        });
      } else if (e.key === "ArrowRight" && nextChapter) {
        navigate({
          to: "/read/$novelId/$chapterId",
          params: {
            novelId: novelSlug,
            chapterId: buildSlugId(nextChapter.title, nextChapter.id),
          },
        });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [novel, novelSlug, prevChapter, nextChapter, navigate]);

  const paragraphs = useMemo(() => {
    if (!chapter?.content) return [];
    return chapter.content
      .split(/\r?\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
  }, [chapter?.content]);

  if (!novel || !chapter) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-extrabold">Không tìm thấy chương truyện</h1>
        <Link
          to="/"
          className="mt-4 rounded-full bg-gradient-brand px-5 py-2.5 text-xs font-bold text-primary-foreground"
        >
          Về Trang Chủ
        </Link>
      </div>
    );
  }

  const saved = isBookmarked(novel.id);
  const fontClass = `reader-font-${settings.fontFamily}`;
  const themeClass = `reader-theme-${settings.theme}`;
  const widthClass = WIDTH_CLASS[settings.maxWidth] || "max-w-3xl";

  return (
    <div
      className={`${themeClass} min-h-screen transition-colors duration-200`}
      style={{
        backgroundColor: "var(--reader-bg)",
        color: "var(--reader-text)",
      }}
    >
      {/* Sticky Reader Toolbar */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--reader-surface) 90%, transparent)",
          borderColor: "var(--reader-border)",
        }}
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to="/novel/$novelId"
              params={{ novelId: novelSlug }}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition hover:opacity-80"
              style={{ borderColor: "var(--reader-border)" }}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Thông tin truyện</span>
            </Link>
            <Link
              to="/"
              title="Trang chủ"
              className="rounded-lg border p-1.5 transition hover:opacity-80"
              style={{ borderColor: "var(--reader-border)" }}
            >
              <Home className="h-4 w-4" />
            </Link>
            <div className="min-w-0 pl-1">
              <p className="truncate text-xs font-bold">{novel.title}</p>
              <p className="truncate text-[11px]" style={{ color: "var(--reader-muted)" }}>
                Chương {chapter.chapterNumber}: {chapter.title}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={async () => {
                const added = await toggleBookmark(novel.id);
                toast.success(added ? "Đã lưu vào Tủ truyện" : "Đã bỏ lưu khỏi Tủ truyện");
              }}
              title="Lưu vào Tủ truyện"
              className="rounded-lg border p-2 transition hover:opacity-80"
              style={{ borderColor: "var(--reader-border)" }}
            >
              {saved ? (
                <BookmarkCheck className="h-4 w-4" style={{ color: "var(--reader-accent)" }} />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowToc((v) => !v);
                setShowSettings(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition hover:opacity-80"
              style={{ borderColor: "var(--reader-border)" }}
            >
              <List className="h-4 w-4" />
              <span className="hidden sm:inline">Mục lục</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowSettings((v) => !v);
                setShowToc(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition hover:opacity-80"
              style={{ borderColor: "var(--reader-border)" }}
            >
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">Tuỳ chỉnh</span>
            </button>
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div
            className="border-t px-4 py-4 shadow-xl"
            style={{
              backgroundColor: "var(--reader-surface)",
              borderColor: "var(--reader-border)",
            }}
          >
            <div className="mx-auto max-w-3xl space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase">Cài đặt trình đọc chữ</span>
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="rounded p-1 hover:opacity-75"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="w-24 font-semibold" style={{ color: "var(--reader-muted)" }}>
                  Màu nền:
                </span>
                {THEME_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateSettings({ theme: t.id })}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-semibold transition ${
                      settings.theme === t.id ? "ring-2 ring-amber-500" : ""
                    }`}
                    style={{ borderColor: "var(--reader-border)" }}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/20"
                      style={{ backgroundColor: t.swatch }}
                    />
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="w-24 font-semibold" style={{ color: "var(--reader-muted)" }}>
                  Phông chữ:
                </span>
                {FONT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateSettings({ fontFamily: f.id })}
                    className={`rounded-lg border px-3 py-1.5 font-semibold transition ${
                      settings.fontFamily === f.id ? "ring-2 ring-amber-500" : ""
                    }`}
                    style={{ borderColor: "var(--reader-border)" }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                  <span className="font-semibold" style={{ color: "var(--reader-muted)" }}>
                    Cỡ chữ:
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ fontSize: Math.max(15, settings.fontSize - 1) })
                    }
                    className="rounded-lg border p-1.5"
                    style={{ borderColor: "var(--reader-border)" }}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center font-bold">{settings.fontSize}px</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ fontSize: Math.min(30, settings.fontSize + 1) })
                    }
                    className="rounded-lg border p-1.5"
                    style={{ borderColor: "var(--reader-border)" }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-semibold" style={{ color: "var(--reader-muted)" }}>
                    Giãn dòng:
                  </span>
                  {[1.6, 1.9, 2.2].map((lh) => (
                    <button
                      key={lh}
                      type="button"
                      onClick={() => updateSettings({ lineHeight: lh })}
                      className={`rounded-lg border px-2.5 py-1 font-semibold ${
                        settings.lineHeight === lh ? "ring-2 ring-amber-500" : ""
                      }`}
                      style={{ borderColor: "var(--reader-border)" }}
                    >
                      {lh}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-semibold" style={{ color: "var(--reader-muted)" }}>
                    Khổ trang:
                  </span>
                  {(
                    [
                      { id: "narrow", label: "Hẹp" },
                      { id: "medium", label: "Vừa" },
                      { id: "wide", label: "Rộng" },
                    ] as const
                  ).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => updateSettings({ maxWidth: w.id })}
                      className={`rounded-lg border px-2.5 py-1 font-semibold ${
                        settings.maxWidth === w.id ? "ring-2 ring-amber-500" : ""
                      }`}
                      style={{ borderColor: "var(--reader-border)" }}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Quick Table of Contents Drawer */}
        {showToc && (
          <div
            className="max-h-96 overflow-y-auto border-t px-4 py-4 shadow-xl"
            style={{
              backgroundColor: "var(--reader-surface)",
              borderColor: "var(--reader-border)",
            }}
          >
            <div className="mx-auto max-w-4xl">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase">
                  Mục lục nhanh ({chapters.length} chương)
                </span>
                <button
                  type="button"
                  onClick={() => setShowToc(false)}
                  className="rounded p-1 hover:opacity-75"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {chapters.map((ch) => {
                  const active = ch.id === chapter.id;
                  return (
                    <Link
                      key={ch.id}
                      to="/read/$novelId/$chapterId"
                      params={{
                        novelId: novelSlug,
                        chapterId: buildSlugId(ch.title, ch.id),
                      }}
                      onClick={() => setShowToc(false)}
                      className={`truncate rounded-lg border px-3 py-2 text-xs font-medium transition ${
                        active ? "font-bold ring-2 ring-amber-500" : "hover:opacity-80"
                      }`}
                      style={{ borderColor: "var(--reader-border)" }}
                    >
                      Chương {ch.chapterNumber}: {ch.title}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Reading Content */}
      <article className={`mx-auto ${widthClass} px-5 py-10 sm:px-8 sm:py-14`}>
        {/* Semantic Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center justify-center gap-1.5 text-xs"
          style={{ color: "var(--reader-muted)" }}
        >
          <Link to="/" className="hover:underline">
            Trang chủ
          </Link>
          <span>›</span>
          <Link to="/novel/$novelId" params={{ novelId: novelSlug }} className="hover:underline">
            {novel.title}
          </Link>
          <span>›</span>
          <span>Chương {chapter.chapterNumber}</span>
        </nav>

        {/* Chapter Heading */}
        <header
          className="mb-10 border-b pb-6 text-center"
          style={{ borderColor: "var(--reader-border)" }}
        >
          {chapter.volumeTitle && (
            <p
              className="text-xs font-bold tracking-widest uppercase"
              style={{ color: "var(--reader-accent)" }}
            >
              {chapter.volumeTitle}
            </p>
          )}
          <h1 className="mt-2 font-serif text-2xl leading-snug font-bold sm:text-3xl">
            Chương {chapter.chapterNumber}: {chapter.title}
          </h1>
          <p className="mt-3 text-xs" style={{ color: "var(--reader-muted)" }}>
            Truyện:{" "}
            <Link
              to="/novel/$novelId"
              params={{ novelId: novelSlug }}
              className="font-semibold hover:underline"
            >
              {novel.title}
            </Link>{" "}
            · Tác giả: {novel.author} · {chapter.wordCount} chữ · Cập nhật{" "}
            {formatRelativeTime(chapter.createdAt)}
          </p>
        </header>

        {/* Novel Body Text */}
        <div
          className={`${fontClass} space-y-5 selection:bg-amber-500/30`}
          style={{
            fontSize: `${settings.fontSize}px`,
            lineHeight: settings.lineHeight,
            textAlign: settings.textAlign,
          }}
        >
          {paragraphs.length === 0 ? (
            <p className="italic opacity-70">Nội dung chương này đang được cập nhật...</p>
          ) : (
            paragraphs.map((para, index) => <p key={index}>{para}</p>)
          )}
        </div>

        {/* Bottom Chapter Navigation */}
        <nav
          aria-label="Điều hướng chương"
          className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t pt-8"
          style={{ borderColor: "var(--reader-border)" }}
        >
          {prevChapter ? (
            <Link
              to="/read/$novelId/$chapterId"
              params={{
                novelId: novelSlug,
                chapterId: buildSlugId(prevChapter.title, prevChapter.id),
              }}
              rel="prev"
              className="inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-xs font-bold transition hover:opacity-80 sm:text-sm"
              style={{
                borderColor: "var(--reader-border)",
                backgroundColor: "var(--reader-surface)",
              }}
            >
              <ChevronLeft className="h-4 w-4" /> Chương trước
            </Link>
          ) : (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-xs opacity-40 sm:text-sm"
              style={{ borderColor: "var(--reader-border)" }}
            >
              <ChevronLeft className="h-4 w-4" /> Đã ở chương đầu
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowToc((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-semibold sm:text-sm"
            style={{
              borderColor: "var(--reader-border)",
              backgroundColor: "var(--reader-surface)",
            }}
          >
            <List className="h-4 w-4" /> Mục lục
          </button>

          {nextChapter ? (
            <Link
              to="/read/$novelId/$chapterId"
              params={{
                novelId: novelSlug,
                chapterId: buildSlugId(nextChapter.title, nextChapter.id),
              }}
              rel="next"
              className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow transition hover:opacity-90 sm:text-sm"
              style={{ backgroundColor: "var(--reader-accent)" }}
            >
              Chương tiếp <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              to="/novel/$novelId"
              params={{ novelId: novelSlug }}
              className="inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-xs font-semibold sm:text-sm"
              style={{
                borderColor: "var(--reader-border)",
                backgroundColor: "var(--reader-surface)",
              }}
            >
              Về trang truyện
            </Link>
          )}
        </nav>

        <p className="mt-4 text-center text-[11px]" style={{ color: "var(--reader-muted)" }}>
          Mẹo: Sử dụng phím mũi tên <strong>←</strong> và <strong>→</strong> trên bàn phím để chuyển
          chương nhanh.
        </p>
      </article>

      {/* Comments wrapper in site theme */}
      <div className="border-t border-border bg-background py-10 text-foreground">
        <div className={`mx-auto ${widthClass} px-5 sm:px-8`}>
          <CommentSection novelId={novel.id} chapterId={chapter.id} />
        </div>
      </div>
    </div>
  );
}

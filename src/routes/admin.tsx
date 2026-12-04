import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Edit3,
  ExternalLink,
  Feather,
  FilePlus2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { NovelCover } from "@/components/NovelCover";
import { useAuth } from "@/lib/auth";
import {
  deleteChapter,
  deleteNovel,
  fetchChapterDetail,
  fetchNovelWithChapters,
  fetchNovels,
  saveChapter,
  saveNovel,
  toggleNovelFeatured,
  uploadNovelCover,
  useNovels,
  useNovelsStatus,
  type ChapterMeta,
  type NovelStatus,
} from "@/lib/novels-store";
import { NOVEL_GENRES, SITE_NAME } from "@/lib/seo";
import { buildSlugId, countWords } from "@/lib/slug";

type StudioSearch = {
  novelId?: string;
};

export const Route = createFileRoute("/admin")({
  validateSearch: (s: Record<string, unknown>): StudioSearch => ({
    novelId: typeof s.novelId === "string" ? s.novelId : undefined,
  }),
  loader: async () => {
    const initialNovels = await fetchNovels();
    return { initialNovels };
  },
  head: () => ({
    meta: [
      { title: `Studio Đăng Truyện & Quản Trị — ${SITE_NAME}` },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AuthorStudioPage,
});

function AuthorStudioPage() {
  const { initialNovels } = Route.useLoaderData();
  const allNovels = useNovels(initialNovels);
  const { missingSchema } = useNovelsStatus();
  const { user, loading: authLoading, isAdmin, isContributor } = useAuth();
  const search = Route.useSearch();

  // Filter novels visible in Studio (Admins see all, Contributors see their own)
  const myNovels = useMemo(() => {
    if (!user) return [];
    if (isAdmin) return allNovels;
    return allNovels.filter((n) => n.createdBy === user.id);
  }, [allNovels, user, isAdmin]);

  // Selected novel state ("new" or existing UUID)
  const [selectedId, setSelectedId] = useState<string>(search.novelId || "new");

  // Novel form fields
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [translator, setTranslator] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [genres, setGenres] = useState<string[]>(["Tiên Hiệp"]);
  const [tagsInput, setTagsInput] = useState("");
  const [status, setStatus] = useState<NovelStatus>("ongoing");
  const [featured, setFeatured] = useState(false);
  const [savingNovel, setSavingNovel] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Chapters state for selected novel
  const [chapters, setChapters] = useState<ChapterMeta[]>([]);
  const [editingChapterId, setEditingChapterId] = useState<string | "new" | null>(null);
  const [chNumber, setChNumber] = useState(1);
  const [chVolume, setChVolume] = useState("");
  const [chTitle, setChTitle] = useState("");
  const [chContent, setChContent] = useState("");
  const [chPublished, setChPublished] = useState(true);
  const [savingChapter, setSavingChapter] = useState(false);

  // Load selected novel details & chapters
  useEffect(() => {
    if (selectedId === "new") {
      setTitle("");
      setAuthor("");
      setTranslator("");
      setSynopsis("");
      setCoverUrl("");
      setGenres(["Tiên Hiệp"]);
      setTagsInput("");
      setStatus("ongoing");
      setFeatured(false);
      setChapters([]);
      setEditingChapterId(null);
      return;
    }

    let active = true;
    fetchNovelWithChapters(selectedId).then(({ novel, chapters: chList }) => {
      if (!active || !novel) return;
      setTitle(novel.title);
      setAuthor(novel.author);
      setTranslator(novel.translator);
      setSynopsis(novel.synopsis);
      setCoverUrl(novel.coverUrl);
      setGenres(novel.genres.length > 0 ? novel.genres : ["Tiên Hiệp"]);
      setTagsInput(novel.tags.join(", "));
      setStatus(novel.status);
      setFeatured(novel.featured);
      setChapters(chList);
      setEditingChapterId(null);
    });
    return () => {
      active = false;
    };
  }, [selectedId]);

  function toggleGenre(name: string) {
    setGenres((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name],
    );
  }

  async function handleCoverFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ảnh bìa tối đa 5MB");
      return;
    }
    setUploadingCover(true);
    try {
      const publicUrl = await uploadNovelCover(file);
      setCoverUrl(publicUrl);
      toast.success("Tải ảnh bìa lên thành công!");
    } catch (err: any) {
      toast.error(err.message || "Không thể tải ảnh bìa");
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSaveNovel(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Vui lòng nhập tên truyện");
      return;
    }
    if (genres.length === 0) {
      toast.error("Hãy chọn ít nhất 1 thể loại");
      return;
    }

    setSavingNovel(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const savedId = await saveNovel({
        id: selectedId === "new" ? undefined : selectedId,
        title,
        author,
        translator,
        synopsis,
        coverUrl,
        genres,
        tags,
        status,
        featured: isAdmin ? featured : undefined,
      });
      toast.success(selectedId === "new" ? "Đã tạo bộ truyện mới!" : "Đã lưu thông tin truyện!");
      setSelectedId(savedId);
    } catch (err: any) {
      toast.error(err.message || "Lỗi khi lưu truyện");
    } finally {
      setSavingNovel(false);
    }
  }

  async function handleDeleteNovel() {
    if (selectedId === "new") return;
    if (!confirm("Bạn chắc chắn muốn xoá vĩnh viễn truyện này và toàn bộ các chương?")) return;
    try {
      await deleteNovel(selectedId);
      toast.success("Đã xoá bộ truyện");
      setSelectedId("new");
    } catch (err: any) {
      toast.error(err.message || "Không thể xoá truyện");
    }
  }

  function startNewChapter() {
    const nextNum =
      chapters.length > 0 ? Math.max(...chapters.map((c) => c.chapterNumber)) + 1 : 1;
    setEditingChapterId("new");
    setChNumber(nextNum);
    setChVolume(chapters[chapters.length - 1]?.volumeTitle ?? "");
    setChTitle("");
    setChContent("");
    setChPublished(true);
  }

  async function startEditChapter(chId: string) {
    try {
      const detail = await fetchChapterDetail(chId);
      if (!detail) return;
      setEditingChapterId(detail.id);
      setChNumber(detail.chapterNumber);
      setChVolume(detail.volumeTitle);
      setChTitle(detail.title);
      setChContent(detail.content);
      setChPublished(detail.isPublished);
    } catch (err: any) {
      toast.error(err.message || "Không tải được nội dung chương");
    }
  }

  async function handleSaveChapter(e: React.FormEvent) {
    e.preventDefault();
    if (selectedId === "new") {
      toast.error("Hãy lưu thông tin bộ truyện trước khi thêm chương");
      return;
    }
    if (!chTitle.trim()) {
      toast.error("Vui lòng nhập tiêu đề chương");
      return;
    }
    if (!chContent.trim()) {
      toast.error("Nội dung chương không được để trống");
      return;
    }

    setSavingChapter(true);
    try {
      await saveChapter({
        id: editingChapterId && editingChapterId !== "new" ? editingChapterId : undefined,
        novelId: selectedId,
        chapterNumber: chNumber,
        volumeTitle: chVolume,
        title: chTitle,
        content: chContent,
        isPublished: chPublished,
      });
      toast.success(editingChapterId === "new" ? "Đã đăng chương mới!" : "Đã cập nhật chương!");
      const refreshed = await fetchNovelWithChapters(selectedId);
      setChapters(refreshed.chapters);
      setEditingChapterId(null);
    } catch (err: any) {
      toast.error(err.message || "Không thể lưu chương");
    } finally {
      setSavingChapter(false);
    }
  }

  async function handleDeleteChapter(chId: string) {
    if (!confirm("Xoá chương truyện này?")) return;
    try {
      await deleteChapter(chId);
      const refreshed = await fetchNovelWithChapters(selectedId);
      setChapters(refreshed.chapters);
      if (editingChapterId === chId) setEditingChapterId(null);
      toast.success("Đã xoá chương");
    } catch (err: any) {
      toast.error(err.message || "Lỗi khi xoá chương");
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main className="mx-auto max-w-4xl px-4 py-20 text-center text-sm text-muted-foreground">
          Đang kiểm tra quyền truy cập Studio...
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main className="mx-auto max-w-lg px-4 py-20 text-center">
          <h1 className="text-2xl font-extrabold">Studio Đăng Truyện Chữ</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Vui lòng đăng nhập tài khoản Tác giả / Quản trị viên để bắt đầu đăng tải tác phẩm.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex rounded-full bg-gradient-brand px-6 py-2.5 text-xs font-bold text-primary-foreground"
          >
            Đăng nhập ngay
          </Link>
        </main>
      </div>
    );
  }

  if (!isContributor) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main className="mx-auto max-w-lg px-4 py-20 text-center">
          <h1 className="text-2xl font-extrabold">Bạn chưa có quyền Tác giả / Dịch giả</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Hãy gửi đơn đăng ký bút danh để Ban quản trị kích hoạt quyền đăng truyện cho tài khoản
            của bạn.
          </p>
          <Link
            to="/apply"
            className="mt-6 inline-flex rounded-full bg-gradient-brand px-6 py-2.5 text-xs font-bold text-primary-foreground"
          >
            Đăng ký làm Tác giả
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary uppercase">
              <Feather className="h-3.5 w-3.5" /> Không Gian Sáng Tác & Biên Tập
            </span>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Studio Quản Lý Truyện Chữ</h1>
          </div>

          {isAdmin && (
            <Link
              to="/admin-applications"
              className="rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold hover:border-primary"
            >
              Duyệt đơn đăng ký Tác giả →
            </Link>
          )}
        </div>

        {missingSchema && (
          <div className="mb-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
            <strong>Lưu ý khởi tạo Supabase mới:</strong> Trước khi lưu truyện mới vào cơ sở dữ
            liệu, bạn hãy mở SQL Editor của project{" "}
            <code className="rounded bg-black/40 px-1.5 py-0.5">vmyrmzuiaavoyjtlzuae</code> và chạy
            nội dung file <code className="rounded bg-black/40 px-1.5 py-0.5">supabase/schema_full.sql</code>{" "}
            để tạo các bảng <code>novels</code>, <code>chapters</code> và bucket ảnh bìa{" "}
            <code>novel-covers</code>.
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Sidebar: My Novels List */}
          <aside className="space-y-4 lg:col-span-4">
            <button
              type="button"
              onClick={() => setSelectedId("new")}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition ${
                selectedId === "new"
                  ? "border-primary bg-gradient-brand text-primary-foreground shadow-glow"
                  : "border-border bg-card hover:border-primary/50"
              }`}
            >
              <Plus className="h-4 w-4" /> Tạo Bộ Truyện Mới
            </button>

            <div className="rounded-2xl border border-border bg-card/60 p-4">
              <h2 className="mb-3 text-xs font-bold tracking-wider text-muted-foreground uppercase">
                {isAdmin ? `Tất cả tác phẩm (${myNovels.length})` : `Tác phẩm của tôi (${myNovels.length})`}
              </h2>

              {myNovels.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Chưa có bộ truyện nào. Bấm "Tạo Bộ Truyện Mới" ở trên để bắt đầu!
                </p>
              ) : (
                <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
                  {myNovels.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => setSelectedId(n.id)}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition ${
                        selectedId === n.id
                          ? "border-primary bg-primary/10"
                          : "border-border/60 bg-background/50 hover:border-primary/40"
                      }`}
                    >
                      <div className="aspect-[3/4] w-11 shrink-0 overflow-hidden rounded-lg bg-secondary">
                        <NovelCover url={n.coverUrl} title={n.title} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{n.title}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {n.author} · {n.chapterCount} chương
                        </p>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleNovelFeatured(n.id, !n.featured).then(() =>
                              toast.success(
                                !n.featured ? "Đã đưa lên Đề cử" : "Đã gỡ khỏi Đề cử",
                              ),
                            );
                          }}
                          title="Đánh dấu Truyện Đề Cử"
                          className={`rounded-lg p-1.5 ${
                            n.featured ? "text-amber-400" : "text-muted-foreground opacity-40 hover:opacity-100"
                          }`}
                        >
                          <Sparkles className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* Right Workspace: Novel Form + Chapter Manager */}
          <div className="space-y-8 lg:col-span-8">
            {/* Novel Metadata Form */}
            <form
              onSubmit={handleSaveNovel}
              className="space-y-5 rounded-3xl border border-border bg-card/70 p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-4">
                <h2 className="flex items-center gap-2 text-lg font-extrabold">
                  <BookOpen className="h-5 w-5 text-primary" />
                  {selectedId === "new" ? "Thông Tin Bộ Truyện Mới" : "Chỉnh Sửa Thông Tin Truyện"}
                </h2>

                {selectedId !== "new" && (
                  <div className="flex items-center gap-2">
                    <Link
                      to="/novel/$novelId"
                      params={{ novelId: buildSlugId(title, selectedId) }}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-primary"
                    >
                      Xem trang truyện <ExternalLink className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={handleDeleteNovel}
                      className="inline-flex items-center gap-1 rounded-full border border-destructive/40 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Xoá truyện
                    </button>
                  </div>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-12">
                {/* Cover Preview + Upload */}
                <div className="sm:col-span-4">
                  <div className="mx-auto aspect-[3/4] w-40 overflow-hidden rounded-2xl border border-border bg-secondary sm:w-full">
                    <NovelCover url={coverUrl} title={title || "Tên truyện mới"} author={author} />
                  </div>
                  <label className="mt-3 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold transition hover:border-primary">
                    <Upload className="h-3.5 w-3.5 text-primary" />
                    {uploadingCover ? "Đang tải lên..." : "Tải ảnh bìa (Storage)"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleCoverFile}
                      disabled={uploadingCover}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="url"
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="Hoặc dán URL ảnh bìa..."
                    className="mt-2 w-full rounded-xl border border-border bg-input px-3 py-2 text-xs outline-none focus:border-primary"
                  />
                </div>

                {/* Fields */}
                <div className="space-y-4 sm:col-span-8">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                      Tên truyện *
                    </label>
                    <input
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="VD: Vạn Cổ Kiếm Tôn"
                      className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                        Tác giả
                      </label>
                      <input
                        value={author}
                        onChange={(e) => setAuthor(e.target.value)}
                        placeholder="Bút danh tác giả"
                        className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                        Dịch giả / Nhóm dịch
                      </label>
                      <input
                        value={translator}
                        onChange={(e) => setTranslator(e.target.value)}
                        placeholder="Bản sáng tác hoặc nhóm dịch"
                        className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                        Trạng thái phát hành
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as NovelStatus)}
                        className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm outline-none focus:border-primary"
                      >
                        <option value="ongoing">Đang ra</option>
                        <option value="completed">Đã hoàn thành (Full)</option>
                        <option value="paused">Tạm ngưng</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                        Từ khoá / Tags (cách nhau dấu phẩy)
                      </label>
                      <input
                        value={tagsInput}
                        onChange={(e) => setTagsInput(e.target.value)}
                        placeholder="Kiếm Đạo, Sảng Văn, Vô Địch"
                        className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  {isAdmin && (
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={featured}
                        onChange={(e) => setFeatured(e.target.checked)}
                        className="h-4 w-4 accent-amber-400"
                      />
                      Hiển thị trong mục Truyện Đề Cử Nổi Bật trang chủ
                    </label>
                  )}
                </div>
              </div>

              {/* Genres Multi-select */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-muted-foreground">
                  Thể loại truyện (chọn 1 hoặc nhiều) *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {NOVEL_GENRES.map((g) => {
                    const active = genres.includes(g.name);
                    return (
                      <button
                        key={g.slug}
                        type="button"
                        onClick={() => toggleGenre(g.name)}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {g.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Synopsis */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                  Văn án / Giới thiệu nội dung (hỗ trợ Markdown)
                </label>
                <textarea
                  rows={5}
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  placeholder="Nhập tóm tắt cốt truyện hấp dẫn để thu hút độc giả..."
                  className="w-full rounded-xl border border-border bg-input p-3.5 text-sm leading-relaxed outline-none focus:border-primary"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingNovel}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-2.5 text-sm font-bold text-primary-foreground shadow-glow disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {savingNovel
                    ? "Đang lưu..."
                    : selectedId === "new"
                      ? "Tạo Truyện & Bắt Đầu Đăng Chương"
                      : "Lưu Thay Đổi Truyện"}
                </button>
              </div>
            </form>

            {/* Chapter Management Section (only when an existing novel is selected) */}
            {selectedId !== "new" && (
              <section className="space-y-5 rounded-3xl border border-border bg-card/70 p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
                  <div>
                    <h2 className="text-lg font-extrabold">
                      Quản Lý Chương Truyện ({chapters.length} chương)
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Hệ thống tự động tính tổng số chữ và cập nhật thứ hạng mới nhất khi bạn đăng
                      chương
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={startNewChapter}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-brand px-4 py-2 text-xs font-bold text-primary-foreground shadow-glow"
                  >
                    <FilePlus2 className="h-4 w-4" /> Viết Chương Mới
                  </button>
                </div>

                {/* Chapter Editor Form */}
                {editingChapterId && (
                  <form
                    onSubmit={handleSaveChapter}
                    className="space-y-4 rounded-2xl border border-primary/40 bg-background/80 p-5"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-primary">
                        {editingChapterId === "new"
                          ? `Đăng Chương Mới (Chương ${chNumber})`
                          : `Chỉnh sửa Chương ${chNumber}`}
                      </h3>
                      <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">
                        {countWords(chContent)} chữ
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                          Số chương *
                        </label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={chNumber}
                          onChange={(e) => setChNumber(Number(e.target.value))}
                          className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm font-bold outline-none focus:border-primary"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                          Tên quyển (tuỳ chọn)
                        </label>
                        <input
                          value={chVolume}
                          onChange={(e) => setChVolume(e.target.value)}
                          placeholder="VD: Quyển 1: Khởi Đầu"
                          className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm outline-none focus:border-primary"
                        />
                      </div>
                      <div className="sm:col-span-6">
                        <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                          Tiêu đề chương *
                        </label>
                        <input
                          required
                          value={chTitle}
                          onChange={(e) => setChTitle(e.target.value)}
                          placeholder="VD: Thiếu niên nơi biên thuỳ"
                          className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm font-semibold outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                        Nội dung chương truyện chữ * (mỗi đoạn cách nhau bằng phím Enter)
                      </label>
                      <textarea
                        required
                        rows={16}
                        value={chContent}
                        onChange={(e) => setChContent(e.target.value)}
                        placeholder="Dán hoặc gõ nội dung chương truyện chữ tại đây..."
                        className="reader-font-serif w-full rounded-xl border border-border bg-input p-4 text-base leading-relaxed outline-none focus:border-primary"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={chPublished}
                          onChange={(e) => setChPublished(e.target.checked)}
                          className="h-4 w-4 accent-amber-400"
                        />
                        Xuất bản công khai ngay (bỏ chọn để lưu nháp)
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingChapterId(null)}
                          className="rounded-full border border-border px-4 py-2 text-xs font-semibold"
                        >
                          Huỷ
                        </button>
                        <button
                          type="submit"
                          disabled={savingChapter}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-brand px-5 py-2 text-xs font-bold text-primary-foreground disabled:opacity-50"
                        >
                          <Save className="h-3.5 w-3.5" />
                          {savingChapter ? "Đang đăng..." : "Lưu Chương Truyện"}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* Existing Chapters List */}
                {chapters.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Bộ truyện này chưa có chương nào. Hãy bấm "Viết Chương Mới" để đăng chương đầu
                    tiên!
                  </p>
                ) : (
                  <div className="divide-y divide-border/60 rounded-2xl border border-border bg-background/40">
                    {chapters.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            Chương {ch.chapterNumber}: {ch.title}
                            {!ch.isPublished && (
                              <span className="ml-2 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                                Bản nháp
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {ch.volumeTitle ? `${ch.volumeTitle} · ` : ""}
                            {ch.wordCount} chữ · {ch.views} lượt đọc
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <Link
                            to="/read/$novelId/$chapterId"
                            params={{
                              novelId: buildSlugId(title, selectedId),
                              chapterId: buildSlugId(ch.title, ch.id),
                            }}
                            title="Đọc thử"
                            className="rounded-lg border border-border p-1.5 text-muted-foreground hover:border-primary hover:text-primary"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => startEditChapter(ch.id)}
                            title="Chỉnh sửa chương"
                            className="rounded-lg border border-border p-1.5 text-muted-foreground hover:border-primary hover:text-primary"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteChapter(ch.id)}
                            title="Xoá chương"
                            className="rounded-lg border border-border p-1.5 text-muted-foreground hover:border-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

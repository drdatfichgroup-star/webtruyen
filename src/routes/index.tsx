import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Feather,
  Flame,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { NovelCard, NovelRowCard } from "@/components/NovelCard";
import { NovelCover } from "@/components/NovelCover";
import { fetchNovels, useNovels } from "@/lib/novels-store";
import { useAuth } from "@/lib/auth";
import { useReadingHistory } from "@/lib/reader-store";
import {
  buildFaqJsonLd,
  buildPageHead,
  NOVEL_GENRES,
  SITE_BRAND_FULL,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
} from "@/lib/seo";
import { buildSlugId, formatCompactNumber } from "@/lib/slug";
import { stripMarkdown } from "@/lib/markdown";

const HOME_FAQS = [
  {
    question: `${SITE_NAME} có những thể loại truyện chữ nào?`,
    answer: `${SITE_NAME} tổng hợp đầy đủ các dòng truyện chữ được yêu thích nhất hiện nay như Tiên Hiệp, Huyền Huyễn, Đô Thị, Ngôn Tình, Kiếm Hiệp, Hệ Thống, Xuyên Không, Trọng Sinh, Khoa Huyễn, Trinh Thám và truyện Full đã hoàn thành.`,
  },
  {
    question: "Làm sao để tuỳ chỉnh màu giấy Sepia, cỡ chữ và lưu lịch sử đọc truyện?",
    answer:
      "Trong trang đọc chương, bạn bấm nút Tuỳ chỉnh ở góc phải phía trên để đổi 5 màu nền dịu mắt (Vàng Sepia, Trắng, Xanh nhạt, Đêm mực, Đen OLED), chọn phông chữ sách in và cỡ chữ. Lịch sử chương đang đọc được lưu tự động và đồng bộ lên đám mây khi đăng nhập.",
  },
  {
    question: `Tác giả và dịch giả làm thế nào để đăng truyện lên ${SITE_NAME}?`,
    answer:
      "Bạn chỉ cần đăng ký tài khoản, gửi thông tin bút danh tại mục Đăng ký Tác giả. Sau khi kích hoạt, bạn có thể sử dụng Studio Đăng Truyện để tạo tác phẩm mới, tải ảnh bìa lên máy chủ lưu trữ và đăng chương tự động đếm chữ.",
  },
];

export const Route = createFileRoute("/")({
  loader: async () => {
    const initialNovels = await fetchNovels();
    return { initialNovels };
  },
  head: ({ loaderData }) => {
    const list = loaderData?.initialNovels ?? [];
    const itemListLd = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `Truyện chữ đề cử nổi bật tại ${SITE_NAME}`,
      itemListElement: list.slice(0, 10).map((n, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: n.title,
        url: `${SITE_URL}/novel/${buildSlugId(n.title, n.id)}`,
      })),
    };

    return buildPageHead({
      title: SITE_BRAND_FULL,
      description: SITE_TAGLINE,
      path: "/",
      keywords: [
        "đọc truyện chữ",
        "truyện chữ online",
        "truyện tiên hiệp",
        "truyện huyền huyễn",
        "truyện ngôn tình full",
        "truyện đô thị",
        "truyện hệ thống",
        "mê truyện các",
      ],
      jsonLd: [itemListLd, buildFaqJsonLd(HOME_FAQS)],
    });
  },
  component: HomePage,
});

function HomePage() {
  const { initialNovels } = Route.useLoaderData();
  const novels = useNovels(initialNovels);
  const { user, isContributor } = useAuth();
  const { history } = useReadingHistory(user?.id);

  const featuredNovels = novels.filter((n) => n.featured);
  const spotlight = featuredNovels[0] ?? novels[0] ?? null;
  const topViewed = [...novels].sort((a, b) => b.views - a.views).slice(0, 8);
  const latestUpdated = [...novels]
    .sort((a, b) => new Date(b.latestChapterAt).getTime() - new Date(a.latestChapterAt).getTime())
    .slice(0, 8);
  const completedNovels = novels.filter((n) => n.status === "completed").slice(0, 6);

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-7xl space-y-14 px-4 py-8">
        {/* Hero Spotlight */}
        {spotlight && (
          <section className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card to-secondary/60 p-6 shadow-2xl sm:p-10">
            <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />

            <div className="relative grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
                    <Sparkles className="h-3.5 w-3.5" /> Truyện Đề Cử Tâm Điểm
                  </span>
                  {spotlight.genres.map((g) => (
                    <span
                      key={g}
                      className="rounded-full border border-border bg-background/60 px-2.5 py-0.5 text-xs text-muted-foreground"
                    >
                      {g}
                    </span>
                  ))}
                </div>

                <h1 className="font-serif text-3xl leading-tight font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                  {spotlight.title}
                </h1>

                <p className="text-sm font-medium text-muted-foreground">
                  Tác giả: <span className="text-foreground">{spotlight.author}</span>
                  {spotlight.translator && (
                    <>
                      {" "}
                      · Chuyển ngữ: <span className="text-foreground">{spotlight.translator}</span>
                    </>
                  )}
                </p>

                <p className="line-clamp-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {stripMarkdown(spotlight.synopsis)}
                </p>

                <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 text-primary" />
                    <strong className="text-foreground">{spotlight.chapterCount}</strong> chương
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Feather className="h-4 w-4 text-accent" />
                    <strong className="text-foreground">
                      {formatCompactNumber(spotlight.wordCount)}
                    </strong>{" "}
                    chữ
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="h-4 w-4 text-amber-400" />
                    <strong className="text-foreground">
                      {formatCompactNumber(spotlight.views)}
                    </strong>{" "}
                    lượt đọc
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to="/novel/$novelId"
                    params={{ novelId: buildSlugId(spotlight.title, spotlight.id) }}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-bold text-primary-foreground shadow-glow transition hover:scale-[1.02]"
                  >
                    <BookOpen className="h-4 w-4" /> Đọc Truyện Ngay
                  </Link>
                  <Link
                    to="/latest"
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-5 py-3 text-sm font-semibold text-foreground transition hover:border-primary/50"
                  >
                    Khám phá Kho Truyện <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="mx-auto w-48 sm:w-56 lg:col-span-4 lg:w-64">
                <Link
                  to="/novel/$novelId"
                  params={{ novelId: buildSlugId(spotlight.title, spotlight.id) }}
                  className="block aspect-[3/4] overflow-hidden rounded-2xl border-2 border-primary/30 shadow-2xl transition duration-500 hover:scale-[1.03]"
                >
                  <NovelCover
                    url={spotlight.coverUrl}
                    title={spotlight.title}
                    author={spotlight.author}
                    priority
                  />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Continue Reading Strip */}
        {history.length > 0 && (
          <section className="rounded-2xl border border-primary/25 bg-card/60 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-foreground sm:text-base">
                <BookMarked className="h-4 w-4 text-primary" /> Đọc Tiếp Gần Đây
              </h2>
              <Link to="/bookmarks" className="text-xs font-semibold text-primary hover:underline">
                Mở Tủ Truyện →
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {history.slice(0, 3).map((item) => (
                <Link
                  key={item.novelId}
                  to="/read/$novelId/$chapterId"
                  params={{
                    novelId: buildSlugId(item.novelTitle, item.novelId),
                    chapterId: buildSlugId(item.chapterTitle, item.chapterId),
                  }}
                  className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/60 p-2.5 transition hover:border-primary/50"
                >
                  <div className="aspect-[3/4] w-11 shrink-0 overflow-hidden rounded-lg bg-secondary">
                    <NovelCover url={item.coverUrl} title={item.novelTitle} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-foreground">{item.novelTitle}</p>
                    <p className="mt-0.5 truncate text-[11px] text-primary">
                      Đọc tiếp Chương {item.chapterNumber}: {item.chapterTitle}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Featured Grid + Top Views Ranking */}
        <div className="grid gap-10 lg:grid-cols-12">
          <section className="lg:col-span-8">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
                <Sparkles className="h-5 w-5 text-primary" /> Biên Tập Viên Đề Cử
              </h2>
              <Link to="/featured" className="text-xs font-semibold text-primary hover:underline">
                Xem tất cả →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {(featuredNovels.length > 0 ? featuredNovels : novels).slice(0, 8).map((novel) => (
                <NovelCard key={novel.id} novel={novel} />
              ))}
            </div>
          </section>

          <aside className="lg:col-span-4">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
                <Flame className="h-5 w-5 text-amber-400" /> Đọc Nhiều Nhất
              </h2>
              <Link to="/featured" className="text-xs font-semibold text-primary hover:underline">
                BXH →
              </Link>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-border/80 bg-card/50 p-4">
              {topViewed.map((n, idx) => (
                <Link
                  key={n.id}
                  to="/novel/$novelId"
                  params={{ novelId: buildSlugId(n.title, n.id) }}
                  className="group flex items-center gap-3 rounded-xl p-2 transition hover:bg-secondary/70"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-extrabold ${
                      idx === 0
                        ? "bg-amber-400 text-stone-950"
                        : idx === 1
                          ? "bg-slate-300 text-stone-950"
                          : idx === 2
                            ? "bg-amber-700 text-amber-50"
                            : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                      {n.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {n.author} · {formatCompactNumber(n.views)} lượt đọc
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </aside>
        </div>

        {/* Latest Updated Novels */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
              <Clock className="h-5 w-5 text-accent" /> Truyện Mới Cập Nhật Chương
            </h2>
            <Link to="/latest" className="text-xs font-semibold text-primary hover:underline">
              Xem kho truyện →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {latestUpdated.map((novel) => (
              <NovelRowCard key={novel.id} novel={novel} />
            ))}
          </div>
        </section>

        {/* Genre Directory */}
        <section>
          <div className="mb-5">
            <h2 className="text-xl font-extrabold tracking-tight">Danh Mục Thể Loại Truyện Chữ</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Đầy đủ các dòng tiểu thuyết và truyện chữ đặc sắc nhất từ cổ chí kim
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
            {NOVEL_GENRES.map((g) => (
              <Link
                key={g.slug}
                to="/genre/$slug"
                params={{ slug: g.slug }}
                className="group rounded-2xl border border-border/70 bg-card/60 p-3.5 transition hover:border-primary/50 hover:bg-card"
              >
                <h3 className="text-sm font-bold text-foreground group-hover:text-primary">
                  {g.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                  {g.description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Completed Novels */}
        {completedNovels.length > 0 && (
          <section>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" /> Truyện Chữ Đã Hoàn Thành (Full)
              </h2>
              <Link
                to="/latest"
                search={{ status: "completed" }}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Xem trọn bộ →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">
              {completedNovels.map((novel) => (
                <NovelCard key={novel.id} novel={novel} />
              ))}
            </div>
          </section>
        )}

        {/* Author Callout */}
        <section className="rounded-3xl border border-primary/30 bg-gradient-to-r from-primary/10 via-card to-accent/10 p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-extrabold sm:text-xl">
                Bạn là Tác giả sáng tác hoặc Dịch giả truyện chữ?
              </h2>
              <p className="mt-1 max-w-2xl text-xs text-muted-foreground sm:text-sm">
                Tham gia Studio của {SITE_NAME} để đăng tải tác phẩm, quản lý chương truyện tự động
                đếm chữ và kết nối hàng ngàn độc giả đam mê văn học mạng.
              </p>
            </div>
            <Link
              to={isContributor ? "/admin" : user ? "/apply" : "/login"}
              className="shrink-0 rounded-full bg-gradient-brand px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-glow"
            >
              {isContributor ? "Mở Studio Đăng Truyện" : "Đăng ký Tác giả ngay"}
            </Link>
          </div>
        </section>

        {/* SEO Semantic Content & FAQ Section */}
        <section className="grid gap-8 rounded-3xl border border-border/70 bg-card/40 p-6 sm:p-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-6">
            <h2 className="text-lg font-extrabold tracking-tight">
              Đọc Truyện Chữ Online Miễn Phí Mượt Mà Tại {SITE_NAME}
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              <strong>{SITE_NAME}</strong> là thư viện đọc truyện chữ trực tuyến được tối ưu chuyên
              biệt cho điện thoại, máy tính bảng và máy tính. Kho nội dung cập nhật liên tục hàng
              ngày các bộ{" "}
              <Link to="/genre/$slug" params={{ slug: "tien-hiep" }} className="text-primary hover:underline">
                truyện Tiên Hiệp
              </Link>
              ,{" "}
              <Link to="/genre/$slug" params={{ slug: "huyen-huyen" }} className="text-primary hover:underline">
                Huyền Huyễn
              </Link>
              ,{" "}
              <Link to="/genre/$slug" params={{ slug: "ngon-tinh" }} className="text-primary hover:underline">
                Ngôn Tình Full
              </Link>
              ,{" "}
              <Link to="/genre/$slug" params={{ slug: "do-thi" }} className="text-primary hover:underline">
                Đô Thị
              </Link>{" "}
              và{" "}
              <Link to="/genre/$slug" params={{ slug: "he-thong" }} className="text-primary hover:underline">
                Hệ Thống
              </Link>{" "}
              chọn lọc.
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Trình đọc thông minh cho phép độc giả tuỳ biến màu giấy đọc sách cổ điển, ghi nhớ vị
              trí chương vừa xem và đánh dấu vào tủ truyện cá nhân chỉ với một chạm.
            </p>
          </div>

          <div className="space-y-3 lg:col-span-6">
            <h3 className="flex items-center gap-2 text-sm font-extrabold tracking-wide uppercase">
              <HelpCircle className="h-4 w-4 text-primary" /> Câu Hỏi Thường Gặp
            </h3>
            <div className="space-y-2.5">
              {HOME_FAQS.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-border/70 bg-background/50 p-3.5 text-xs"
                >
                  <summary className="cursor-pointer font-bold text-foreground">
                    {faq.question}
                  </summary>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

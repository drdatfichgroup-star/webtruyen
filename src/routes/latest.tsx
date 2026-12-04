import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Filter, Search } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { NovelRowCard } from "@/components/NovelCard";
import { SeoBreadcrumbs } from "@/components/SeoBreadcrumbs";
import { fetchNovels, useNovels } from "@/lib/novels-store";
import {
  buildBreadcrumbJsonLd,
  buildPageHead,
  NOVEL_GENRES,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";
import { buildSlugId, slugify } from "@/lib/slug";

type CatalogSearch = {
  q?: string;
  genre?: string;
  status?: "all" | "ongoing" | "completed" | "paused";
  sort?: "latest" | "views" | "words" | "chapters";
};

export const Route = createFileRoute("/latest")({
  validateSearch: (search: Record<string, unknown>): CatalogSearch => ({
    q: typeof search.q === "string" ? search.q : undefined,
    genre: typeof search.genre === "string" ? search.genre : undefined,
    status:
      search.status === "ongoing" || search.status === "completed" || search.status === "paused"
        ? search.status
        : "all",
    sort:
      search.sort === "views" || search.sort === "words" || search.sort === "chapters"
        ? search.sort
        : "latest",
  }),
  loaderDeps: ({ search }) => ({
    hasQueryFilter: Boolean(
      search.q ||
        search.genre ||
        (search.status && search.status !== "all") ||
        (search.sort && search.sort !== "latest"),
    ),
  }),
  loader: async ({ deps }) => {
    const initialNovels = await fetchNovels();
    return { initialNovels, hasQueryFilter: deps.hasQueryFilter };
  },
  head: ({ loaderData }) => {
    const novels = loaderData?.initialNovels ?? [];
    const hasFilter = Boolean(loaderData?.hasQueryFilter);

    const collectionLd = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Kho Truyện Chữ Mới Cập Nhật — ${SITE_NAME}`,
      url: `${SITE_URL}/latest`,
      mainEntity: {
        "@type": "ItemList",
        itemListElement: novels.slice(0, 20).map((n, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: n.title,
          url: `${SITE_URL}/novel/${buildSlugId(n.title, n.id)}`,
        })),
      },
    };

    const breadcrumbLd = buildBreadcrumbJsonLd([
      { name: "Trang chủ", path: "/" },
      { name: "Kho truyện chữ", path: "/latest" },
    ]);

    return buildPageHead({
      title: `Kho Truyện Chữ Mới Cập Nhật & Lọc Truyện Nâng Cao — ${SITE_NAME}`,
      description:
        "Danh sách truyện chữ mới cập nhật chương liên tục: tìm kiếm theo tên truyện, tác giả, lọc truyện Full hoàn thành, Tiên Hiệp, Huyền Huyễn, Ngôn Tình.",
      path: "/latest",
      noindex: hasFilter,
      keywords: [
        "truyện mới cập nhật",
        "kho truyện chữ",
        "tìm truyện chữ",
        "truyện chữ hoàn thành",
      ],
      jsonLd: [collectionLd, breadcrumbLd],
    });
  },
  component: CatalogPage,
});

function CatalogPage() {
  const { initialNovels } = Route.useLoaderData();
  const novels = useNovels(initialNovels);
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [text, setText] = useState(search.q ?? "");

  function updateFilter(patch: Partial<CatalogSearch>) {
    navigate({
      to: "/latest",
      search: { ...search, ...patch },
    });
  }

  const filtered = useMemo(() => {
    const qNorm = slugify(search.q ?? "").replace(/-/g, " ");
    const genreSlug = search.genre ? slugify(search.genre) : "";

    const list = novels.filter((n) => {
      if (search.status && search.status !== "all" && n.status !== search.status) {
        return false;
      }
      if (genreSlug) {
        const hasGenre = n.genres.some((g) => slugify(g) === genreSlug);
        if (!hasGenre) return false;
      }
      if (qNorm) {
        const haystack = slugify(`${n.title} ${n.author} ${n.translator} ${n.tags.join(" ")}`).replace(
          /-/g,
          " ",
        );
        if (!haystack.includes(qNorm)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (search.sort === "views") return b.views - a.views;
      if (search.sort === "words") return b.wordCount - a.wordCount;
      if (search.sort === "chapters") return b.chapterCount - a.chapterCount;
      return new Date(b.latestChapterAt).getTime() - new Date(a.latestChapterAt).getTime();
    });
  }, [novels, search]);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-8">
        <SeoBreadcrumbs items={[{ label: "Kho truyện chữ" }]} />

        <div className="rounded-3xl border border-border bg-card/70 p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Kho Truyện Chữ Mới Cập Nhật
              </h1>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Tìm thấy <strong className="text-foreground">{filtered.length}</strong> bộ truyện phù
                hợp
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateFilter({ q: text.trim() || undefined });
              }}
              className="flex w-full max-w-md items-center gap-2 rounded-full border border-border bg-background px-3.5 py-1.5"
            >
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tìm tên truyện, tác giả, dịch giả..."
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button
                type="submit"
                className="rounded-full bg-gradient-brand px-4 py-1.5 text-xs font-bold text-primary-foreground"
              >
                Tìm
              </button>
            </form>
          </div>

          <div className="mt-6 space-y-4 border-t border-border/60 pt-5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-semibold text-muted-foreground">
                <Filter className="h-3.5 w-3.5" /> Trạng thái:
              </span>
              {(
                [
                  { id: "all", label: "Tất cả" },
                  { id: "ongoing", label: "Đang ra" },
                  { id: "completed", label: "Hoàn thành" },
                  { id: "paused", label: "Tạm ngưng" },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => updateFilter({ status: st.id })}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    (search.status ?? "all") === st.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {st.label}
                </button>
              ))}

              <span className="ml-auto font-semibold text-muted-foreground">Sắp xếp:</span>
              {(
                [
                  { id: "latest", label: "Mới cập nhật" },
                  { id: "views", label: "Lượt đọc" },
                  { id: "words", label: "Số chữ" },
                  { id: "chapters", label: "Số chương" },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updateFilter({ sort: s.id })}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    (search.sort ?? "latest") === s.id
                      ? "bg-accent text-accent-foreground font-bold"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateFilter({ genre: undefined })}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  !search.genre
                    ? "bg-primary/20 text-primary border border-primary/40"
                    : "bg-background/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                Mọi thể loại
              </button>
              {NOVEL_GENRES.map((g) => (
                <button
                  key={g.slug}
                  type="button"
                  onClick={() => updateFilter({ genre: g.slug })}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    search.genre === g.slug
                      ? "bg-primary/20 text-primary border border-primary/40"
                      : "bg-background/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {g.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
            <p className="text-base font-semibold">Không tìm thấy truyện phù hợp với bộ lọc</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Hãy thử xoá từ khoá hoặc chọn thể loại khác.
            </p>
            <button
              type="button"
              onClick={() => {
                setText("");
                navigate({ to: "/latest", search: {} });
              }}
              className="mt-4 rounded-full bg-secondary px-4 py-2 text-xs font-semibold hover:bg-primary hover:text-primary-foreground"
            >
              Đặt lại bộ lọc
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {filtered.map((novel) => (
              <NovelRowCard key={novel.id} novel={novel} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

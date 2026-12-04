import { createFileRoute, Link } from "@tanstack/react-router";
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

export const Route = createFileRoute("/genre/$slug")({
  loader: async () => {
    const initialNovels = await fetchNovels();
    return { initialNovels };
  },
  head: ({ params, loaderData }) => {
    const found = NOVEL_GENRES.find((g) => g.slug === params.slug);
    const name = found ? found.name : params.slug;
    const allNovels = loaderData?.initialNovels ?? [];
    const matched = allNovels.filter((n) => n.genres.some((g) => slugify(g) === params.slug));
    const canonicalPath = `/genre/${params.slug}`;

    const collectionLd = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Truyện ${name} Hay Nhất — ${SITE_NAME}`,
      description: found?.seoIntro || `Danh sách truyện chữ thể loại ${name} cập nhật mới nhất.`,
      url: `${SITE_URL}${canonicalPath}`,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: matched.length,
        itemListElement: matched.slice(0, 20).map((n, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: n.title,
          url: `${SITE_URL}/novel/${buildSlugId(n.title, n.id)}`,
        })),
      },
    };

    const breadcrumbLd = buildBreadcrumbJsonLd([
      { name: "Trang chủ", path: "/" },
      { name: "Kho truyện", path: "/latest" },
      { name: `Truyện ${name}`, path: canonicalPath },
    ]);

    return buildPageHead({
      title: `Truyện ${name} Hay Nhất Mới Cập Nhật — Đọc Truyện Chữ ${name} | ${SITE_NAME}`,
      description:
        found?.seoIntro.slice(0, 160) ||
        `Tuyển tập truyện chữ thể loại ${name} chọn lọc hay nhất, cập nhật chương mới liên tục tại ${SITE_NAME}.`,
      path: canonicalPath,
      keywords: found?.keywords ?? [`truyện ${name.toLowerCase()}`, `đọc truyện ${name.toLowerCase()}`],
      jsonLd: [collectionLd, breadcrumbLd],
    });
  },
  component: GenrePage,
});

function GenrePage() {
  const { slug } = Route.useParams();
  const { initialNovels } = Route.useLoaderData();
  const novels = useNovels(initialNovels);

  const genreInfo = NOVEL_GENRES.find((g) => g.slug === slug);
  const genreName = genreInfo?.name || slug;

  const matched = novels.filter((n) => n.genres.some((g) => slugify(g) === slug));

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-8">
        <SeoBreadcrumbs
          items={[{ label: "Kho truyện", to: "/latest" }, { label: `Truyện ${genreName}` }]}
        />

        <div className="rounded-3xl border border-border bg-card/70 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-3xl">
              <span className="text-xs font-bold tracking-wider text-primary uppercase">
                Thể Loại Truyện Chữ
              </span>
              <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
                Truyện {genreName} Chọn Lọc Hay Nhất
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {genreInfo?.seoIntro ||
                  `Danh sách các bộ truyện chữ thể loại ${genreName} mới cập nhật và được yêu thích nhất tại ${SITE_NAME}.`}
              </p>
            </div>
            <span className="rounded-full border border-border bg-background/70 px-4 py-1.5 text-xs font-semibold">
              {matched.length} tác phẩm
            </span>
          </div>

          <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border/60 pt-4">
            {NOVEL_GENRES.map((g) => (
              <Link
                key={g.slug}
                to="/genre/$slug"
                params={{ slug: g.slug }}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  g.slug === slug
                    ? "bg-primary text-primary-foreground font-bold"
                    : "bg-background/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                {g.name}
              </Link>
            ))}
          </div>
        </div>

        {matched.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border p-12 text-center">
            <p className="font-semibold">Chưa có bộ truyện nào thuộc thể loại {genreName}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Bạn có thể khám phá các thể loại khác hoặc đăng tải tác phẩm mới trong Studio.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {matched.map((novel) => (
              <NovelRowCard key={novel.id} novel={novel} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { NovelRowCard } from "@/components/NovelCard";
import { fetchNovels, useNovels } from "@/lib/novels-store";
import { NOVEL_GENRES, SITE_NAME } from "@/lib/seo";
import { slugify } from "@/lib/slug";

export const Route = createFileRoute("/genre/$slug")({
  loader: async () => {
    const initialNovels = await fetchNovels();
    return { initialNovels };
  },
  head: ({ params }) => {
    const found = NOVEL_GENRES.find((g) => g.slug === params.slug);
    const name = found ? found.name : params.slug;
    return {
      meta: [
        { title: `Truyện ${name} Hay Nhất — ${SITE_NAME}` },
        {
          name: "description",
          content: found?.description || `Danh sách truyện chữ thể loại ${name} cập nhật mới nhất.`,
        },
      ],
    };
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
        <div className="rounded-3xl border border-border bg-card/70 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold tracking-wider text-primary uppercase">
                Thể Loại Truyện Chữ
              </span>
              <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Truyện {genreName}</h1>
              {genreInfo && (
                <p className="mt-1.5 text-sm text-muted-foreground">{genreInfo.description}</p>
              )}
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

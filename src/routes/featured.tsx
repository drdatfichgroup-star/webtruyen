import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Award, CheckCircle2, Flame, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { NovelRowCard } from "@/components/NovelCard";
import { SeoBreadcrumbs } from "@/components/SeoBreadcrumbs";
import { fetchNovels, useNovels } from "@/lib/novels-store";
import { buildBreadcrumbJsonLd, buildPageHead, SITE_NAME, SITE_URL } from "@/lib/seo";
import { buildSlugId } from "@/lib/slug";

export const Route = createFileRoute("/featured")({
  loader: async () => {
    const initialNovels = await fetchNovels();
    return { initialNovels };
  },
  head: ({ loaderData }) => {
    const top = [...(loaderData?.initialNovels ?? [])].sort((a, b) => b.views - a.views);
    const rankingLd = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Bảng Xếp Hạng Truyện Chữ Đọc Nhiều Nhất — ${SITE_NAME}`,
      url: `${SITE_URL}/featured`,
      mainEntity: {
        "@type": "ItemList",
        itemListElement: top.slice(0, 15).map((n, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: n.title,
          url: `${SITE_URL}/novel/${buildSlugId(n.title, n.id)}`,
        })),
      },
    };

    const breadcrumbLd = buildBreadcrumbJsonLd([
      { name: "Trang chủ", path: "/" },
      { name: "Bảng xếp hạng", path: "/featured" },
    ]);

    return buildPageHead({
      title: `Bảng Xếp Hạng Truyện Chữ Hay Nhất & Đọc Nhiều Nhất — ${SITE_NAME}`,
      description:
        "Phong Vân Bảng: Bảng xếp hạng top truyện chữ được đọc nhiều nhất, biên tập viên đề cử và truyện Full dài kỳ hay nhất tại Mê Truyện Các.",
      path: "/featured",
      keywords: [
        "bảng xếp hạng truyện chữ",
        "top truyện hay",
        "truyện đọc nhiều nhất",
        "truyện đề cử",
      ],
      jsonLd: [rankingLd, breadcrumbLd],
    });
  },
  component: RankingPage,
});

function RankingPage() {
  const { initialNovels } = Route.useLoaderData();
  const novels = useNovels(initialNovels);
  const [tab, setTab] = useState<"views" | "featured" | "words" | "completed">("views");

  const list = (() => {
    if (tab === "featured") {
      const f = novels.filter((n) => n.featured);
      return f.length > 0 ? f : novels;
    }
    if (tab === "words") {
      return [...novels].sort((a, b) => b.wordCount - a.wordCount);
    }
    if (tab === "completed") {
      return novels.filter((n) => n.status === "completed");
    }
    return [...novels].sort((a, b) => b.views - a.views);
  })();

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <SeoBreadcrumbs items={[{ label: "Bảng xếp hạng" }]} />

        <header className="mb-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
            <Award className="h-3.5 w-3.5" /> Phong Vân Bảng
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Bảng Xếp Hạng Truyện Chữ
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Tổng hợp những tác phẩm được cộng đồng đạo hữu yêu thích và theo dõi nhiều nhất
          </p>

          <div className="mt-6 inline-flex flex-wrap justify-center gap-2 rounded-2xl border border-border bg-card p-1.5">
            <button
              type="button"
              onClick={() => setTab("views")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === "views"
                  ? "bg-gradient-brand text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Flame className="h-3.5 w-3.5" /> Top Lượt Đọc
            </button>
            <button
              type="button"
              onClick={() => setTab("featured")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === "featured"
                  ? "bg-gradient-brand text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> Đề Cử Tâm Điểm
            </button>
            <button
              type="button"
              onClick={() => setTab("words")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === "words"
                  ? "bg-gradient-brand text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Top Số Chữ
            </button>
            <button
              type="button"
              onClick={() => setTab("completed")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === "completed"
                  ? "bg-gradient-brand text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Đã Hoàn Thành
            </button>
          </div>
        </header>

        {list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Chưa có truyện nào trong mục này.
          </div>
        ) : (
          <div className="space-y-3.5">
            {list.map((novel, idx) => (
              <NovelRowCard key={novel.id} novel={novel} rank={idx + 1} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

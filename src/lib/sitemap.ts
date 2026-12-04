import { NOVEL_GENRES, SITE_NAME, SITE_TAGLINE, xmlEscape } from "./seo";
import { supabase } from "../integrations/supabase/client";
import { buildSlugId, slugify } from "./slug";

export async function generateSitemapXml(origin: string): Promise<string> {
  const now = new Date().toISOString();
  const safeIso = (v: string | null | undefined) => {
    if (!v) return now;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? now : d.toISOString();
  };

  const urls: string[] = [
    `<url><loc>${xmlEscape(`${origin}/`)}</loc><lastmod>${now}</lastmod><changefreq>hourly</changefreq><priority>1.0</priority></url>`,
    `<url><loc>${xmlEscape(`${origin}/latest`)}</loc><lastmod>${now}</lastmod><changefreq>hourly</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${xmlEscape(`${origin}/featured`)}</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${xmlEscape(`${origin}/about`)}</loc><lastmod>${now}</lastmod><changefreq>monthly</changefreq><priority>0.5</priority></url>`,
    `<url><loc>${xmlEscape(`${origin}/contact`)}</loc><lastmod>${now}</lastmod><changefreq>monthly</changefreq><priority>0.5</priority></url>`,
    `<url><loc>${xmlEscape(`${origin}/terms`)}</loc><lastmod>${now}</lastmod><changefreq>yearly</changefreq><priority>0.3</priority></url>`,
    `<url><loc>${xmlEscape(`${origin}/privacy`)}</loc><lastmod>${now}</lastmod><changefreq>yearly</changefreq><priority>0.3</priority></url>`,
    `<url><loc>${xmlEscape(`${origin}/dmca`)}</loc><lastmod>${now}</lastmod><changefreq>yearly</changefreq><priority>0.3</priority></url>`,
  ];

  const addedGenreSlugs = new Set<string>();
  for (const g of NOVEL_GENRES) {
    addedGenreSlugs.add(g.slug);
    urls.push(
      `<url><loc>${xmlEscape(`${origin}/genre/${g.slug}`)}</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
    );
  }

  try {
    const { data: novels } = await supabase
      .from("novels")
      .select("id,title,latest_chapter_at,updated_at,created_at,genres")
      .order("latest_chapter_at", { ascending: false })
      .limit(2000);

    const novelIds = (novels ?? []).map((n) => n.id);
    const chaptersByNovel: Record<
      string,
      Array<{ id: string; title: string; updated_at?: string; created_at: string }>
    > = {};

    if (novelIds.length > 0) {
      const { data: chapters } = await supabase
        .from("chapters")
        .select("id,title,created_at,updated_at,novel_id")
        .in("novel_id", novelIds)
        .eq("is_published", true)
        .order("chapter_number", { ascending: true });

      for (const ch of chapters ?? []) {
        (chaptersByNovel[ch.novel_id] ||= []).push(ch);
      }
    }

    for (const n of novels ?? []) {
      const nSlug = buildSlugId(n.title, n.id);
      const nMod = safeIso(n.latest_chapter_at || n.updated_at || n.created_at);
      urls.push(
        `<url><loc>${xmlEscape(`${origin}/novel/${nSlug}`)}</loc><lastmod>${nMod}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
      );

      for (const g of n.genres ?? []) {
        const gs = slugify(g);
        if (gs && !addedGenreSlugs.has(gs)) {
          addedGenreSlugs.add(gs);
          urls.push(
            `<url><loc>${xmlEscape(`${origin}/genre/${gs}`)}</loc><lastmod>${now}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
          );
        }
      }

      for (const ch of chaptersByNovel[n.id] ?? []) {
        const chSlug = buildSlugId(ch.title, ch.id);
        const chMod = safeIso(ch.updated_at || ch.created_at);
        urls.push(
          `<url><loc>${xmlEscape(`${origin}/read/${nSlug}/${chSlug}`)}</loc><lastmod>${chMod}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
        );
      }
    }
  } catch (err) {
    console.error("Sitemap generation fallback:", err);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
}

export function generateRobotsTxt(origin: string): string {
  return [
    `# Robots.txt — ${SITE_NAME}`,
    "Content-Signal: search=yes, ai-train=yes, ai-input=yes, use=full",
    "",
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /admin-applications",
    "Disallow: /apply",
    "Disallow: /login",
    "Disallow: /signin",
    "Disallow: /bookmarks",
    "",
    "User-agent: Googlebot",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /admin-applications",
    "Disallow: /apply",
    "Disallow: /login",
    "Disallow: /signin",
    "Disallow: /bookmarks",
    "",
    "User-agent: OAI-SearchBot",
    "Allow: /",
    "",
    "User-agent: PerplexityBot",
    "Allow: /",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    `Sitemap: ${origin}/sitemap-index.xml`,
    "",
  ].join("\n");
}

export async function generateLlmsTxt(origin: string): Promise<string> {
  const lines: string[] = [
    `# ${SITE_NAME} — Nền Tảng Đọc Truyện Chữ Online`,
    "",
    `> ${SITE_TAGLINE}`,
    "",
    "## Các chuyên mục chính",
    `- [Trang chủ](${origin}/): Truyện đề cử nổi bật, mới cập nhật chương và bảng xếp hạng đọc nhiều.`,
    `- [Kho truyện chữ](${origin}/latest): Tìm kiếm, lọc truyện theo thể loại, trạng thái hoàn thành và số chữ.`,
    `- [Bảng xếp hạng](${origin}/featured): Top lượt đọc, biên tập viên đề cử và truyện Full.`,
    "",
    "## Thể loại truyện chữ",
    ...NOVEL_GENRES.map((g) => `- [${g.name}](${origin}/genre/${g.slug}): ${g.description}`),
  ];

  try {
    const { data: novels } = await supabase
      .from("novels")
      .select("id,title,author,genres,chapter_count")
      .order("views", { ascending: false })
      .limit(25);

    if (novels && novels.length > 0) {
      lines.push("", "## Tác phẩm tiêu biểu");
      for (const n of novels) {
        const slug = buildSlugId(n.title, n.id);
        lines.push(
          `- [${n.title}](${origin}/novel/${slug}) — Tác giả: ${n.author} (${(n.genres ?? []).join(", ")}, ${n.chapter_count ?? 0} chương)`,
        );
      }
    }
  } catch {
    // ignore
  }

  return lines.join("\n");
}

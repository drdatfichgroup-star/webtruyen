import { createFileRoute } from "@tanstack/react-router";
import { resolveOrigin, xmlEscape } from "@/lib/seo";

export const Route = createFileRoute("/sitemap-index.xml")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const origin = resolveOrigin(request.url);
        const now = new Date().toISOString();
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap>\n    <loc>${xmlEscape(`${origin}/sitemap.xml`)}</loc>\n    <lastmod>${now}</lastmod>\n  </sitemap>\n</sitemapindex>`;
        return new Response(xml, {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=1800",
          },
        });
      },
    },
  },
});

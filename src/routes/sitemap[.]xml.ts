import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { buildSlugId, slugify } from "@/lib/slug";
import { SITE_URL } from "@/lib/seo";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const origin = SITE_URL;
        const now = new Date().toISOString();
        const urls: string[] = [
          `<url><loc>${origin}/</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
          `<url><loc>${origin}/featured</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
          `<url><loc>${origin}/latest</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
        ];

        try {
          const { data: novels } = await supabase
            .from("novels")
            .select("id,title,updated_at,created_at,genres")
            .order("updated_at", { ascending: false })
            .limit(1000);

          const genreSet = new Set<string>();
          for (const n of novels ?? []) {
            const nSlug = buildSlugId(n.title, n.id);
            urls.push(
              `<url><loc>${origin}/novel/${nSlug}</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
            );
            for (const g of n.genres ?? []) {
              const gs = slugify(g);
              if (gs) genreSet.add(gs);
            }
          }
          for (const gs of genreSet) {
            urls.push(
              `<url><loc>${origin}/genre/${gs}</loc><lastmod>${now}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
            );
          }
        } catch {
          // fallback
        }

        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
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

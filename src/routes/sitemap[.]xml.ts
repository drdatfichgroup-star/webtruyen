import { createFileRoute } from "@tanstack/react-router";
import { generateSitemapXml } from "@/lib/sitemap";
import { resolveOrigin } from "@/lib/seo";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = resolveOrigin(request.url);
        const xml = await generateSitemapXml(origin);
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

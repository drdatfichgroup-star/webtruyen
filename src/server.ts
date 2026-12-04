import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { SITE_NAME, SITE_URL } from "./lib/seo";
import { supabase } from "./integrations/supabase/client";
import { buildSlugId, slugify } from "./lib/slug";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m as { default?: ServerEntry }).default ?? (m as unknown as ServerEntry),
    );
  }
  return serverEntryPromise;
}

function brandedErrorResponse(): Response {
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isCatastrophicSsrErrorBody(body: string, responseStatus: number): boolean {
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return false;
  }

  if (!payload || Array.isArray(payload) || typeof payload !== "object") {
    return false;
  }

  const fields = payload as Record<string, unknown>;
  const expectedKeys = new Set(["message", "status", "unhandled"]);
  if (!Object.keys(fields).every((key) => expectedKeys.has(key))) {
    return false;
  }

  return (
    fields.unhandled === true &&
    fields.message === "HTTPError" &&
    (fields.status === undefined || fields.status === responseStatus)
  );
}

async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isCatastrophicSsrErrorBody(body, response.status)) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return brandedErrorResponse();
}

const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; frame-ancestors 'self';",
};

function applySecurityHeaders(res: Response, requestUrl?: string): Response {
  const headers = new Headers(res.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }

  if (requestUrl) {
    try {
      const url = new URL(requestUrl);
      const p = url.pathname.toLowerCase();
      if (
        p.startsWith("/admin") ||
        p.startsWith("/apply") ||
        p.startsWith("/login") ||
        p.startsWith("/signin") ||
        p.startsWith("/bookmarks")
      ) {
        headers.set("X-Robots-Tag", "noindex, nofollow");
      }
    } catch {
      // ignore
    }
  }

  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

async function generateSitemapXml(origin: string): Promise<string> {
  const now = new Date().toISOString();
  const safeIso = (v: string | null | undefined) => {
    if (!v) return now;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? now : d.toISOString();
  };

  const urls: string[] = [
    `<url><loc>${origin}/</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    `<url><loc>${origin}/featured</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
    `<url><loc>${origin}/latest</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
    `<url><loc>${origin}/about</loc><lastmod>${now}</lastmod><changefreq>monthly</changefreq><priority>0.5</priority></url>`,
  ];

  try {
    const { data: novels } = await supabase
      .from("novels")
      .select("id,title,updated_at,created_at,genres")
      .order("updated_at", { ascending: false })
      .limit(1000);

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

    const genreSet = new Set<string>();
    for (const n of novels ?? []) {
      const nSlug = buildSlugId(n.title, n.id);
      urls.push(
        `<url><loc>${origin}/novel/${nSlug}</loc><lastmod>${safeIso(n.updated_at || n.created_at)}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
      );

      for (const g of n.genres ?? []) {
        const gs = slugify(g);
        if (gs) genreSet.add(gs);
      }

      for (const ch of chaptersByNovel[n.id] ?? []) {
        const chSlug = buildSlugId(ch.title, ch.id);
        urls.push(
          `<url><loc>${origin}/read/${nSlug}/${chSlug}</loc><lastmod>${safeIso(ch.updated_at || ch.created_at)}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
        );
      }
    }

    for (const gs of genreSet) {
      urls.push(
        `<url><loc>${origin}/genre/${gs}</loc><lastmod>${now}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
      );
    }
  } catch (err) {
    console.error("Sitemap generation fallback:", err);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      if (env && typeof env === "object") {
        if (typeof process === "undefined") {
          (globalThis as any).process = { env: {} };
        }
        if (!process.env) {
          process.env = {};
        }
        Object.assign(process.env, env);
      }

      const url = new URL(request.url);
      const pathname = url.pathname.toLowerCase();

      if (pathname === "/sitemap.xml") {
        const xml = await generateSitemapXml(SITE_URL);
        return new Response(xml, {
          status: 200,
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=1800",
          },
        });
      }

      if (pathname === "/robots.txt") {
        const body = [
          `# Robots.txt — ${SITE_NAME}`,
          "User-agent: *",
          "Allow: /",
          "Disallow: /admin",
          "Disallow: /admin-applications",
          "Disallow: /apply",
          "Disallow: /bookmarks",
          "",
          `Sitemap: ${SITE_URL}/sitemap.xml`,
          "",
        ].join("\n");

        return new Response(body, {
          status: 200,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return applySecurityHeaders(normalized, request.url);
    } catch (error) {
      console.error(error);
      return applySecurityHeaders(brandedErrorResponse(), request?.url);
    }
  },
};

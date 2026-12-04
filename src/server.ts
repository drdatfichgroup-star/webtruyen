import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { resolveOrigin, xmlEscape } from "./lib/seo";
import { generateLlmsTxt, generateRobotsTxt, generateSitemapXml } from "./lib/sitemap";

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
  "Content-Signal": "search=yes, ai-train=yes, ai-input=yes, use=full",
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
      } else {
        headers.set(
          "X-Robots-Tag",
          "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
        );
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
      const origin = resolveOrigin(request.url);

      // 1. Canonical trailing-slash removal (301)
      if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
        const cleanPath = url.pathname.replace(/\/+$/, "");
        return Response.redirect(`${origin}${cleanPath}${url.search}`, 301);
      }

      const pathname = url.pathname.toLowerCase();

      // 2. Redirect legacy /comic/... paths to /novel/... (301)
      if (pathname.startsWith("/comic/")) {
        const rest = url.pathname.slice("/comic/".length);
        return Response.redirect(`${origin}/novel/${rest}${url.search}`, 301);
      }

      // 3. Dynamic XML Sitemap
      if (pathname === "/sitemap.xml") {
        const xml = await generateSitemapXml(origin);
        return new Response(xml, {
          status: 200,
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=1800, s-maxage=1800",
            "x-content-type-options": "nosniff",
          },
        });
      }

      // 4. Dynamic Sitemap Index
      if (pathname === "/sitemap-index.xml" || pathname === "/sitemap_index.xml") {
        const now = new Date().toISOString();
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap>\n    <loc>${xmlEscape(`${origin}/sitemap.xml`)}</loc>\n    <lastmod>${now}</lastmod>\n  </sitemap>\n</sitemapindex>`;
        return new Response(xml, {
          status: 200,
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=1800, s-maxage=1800",
            "x-content-type-options": "nosniff",
          },
        });
      }

      // 5. Dynamic Robots.txt
      if (pathname === "/robots.txt") {
        return new Response(generateRobotsTxt(origin), {
          status: 200,
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        });
      }

      // 6. Dynamic AI Search Discovery (/llms.txt)
      if (pathname === "/llms.txt") {
        const txt = await generateLlmsTxt(origin);
        return new Response(txt, {
          status: 200,
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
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

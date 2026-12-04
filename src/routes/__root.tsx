import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useNavigate,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useState } from "react";
import { Compass, Home, Search, Sparkles } from "lucide-react";
import { Toaster } from "sonner";
import appCss from "../styles.css?url";
import { AuthProvider } from "@/lib/auth";
import {
  buildWebsiteJsonLd,
  SITE_BRAND_FULL,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
} from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useNovels } from "@/lib/novels-store";
import { NovelCard } from "@/components/NovelCard";

function NotFoundComponent() {
  const novels = useNovels();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-16 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <Compass className="h-3.5 w-3.5" /> Không tìm thấy trang (404)
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
          Trang bạn tìm không tồn tại
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground sm:text-base">
          Đường dẫn có thể đã thay đổi hoặc bộ truyện đã được cập nhật lại. Bạn hãy thử tìm kiếm tên
          truyện bên dưới nhé.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ to: "/latest", search: q.trim() ? { q: q.trim() } : {} });
          }}
          className="mx-auto mt-6 flex max-w-md items-center gap-2 rounded-full border border-border bg-card p-1.5 shadow-lg focus-within:border-primary"
        >
          <Search className="ml-3 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nhập tên truyện hoặc tác giả..."
            className="flex-1 bg-transparent px-2 text-sm outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-gradient-brand px-4 py-2 text-xs font-bold text-primary-foreground"
          >
            Tìm kiếm
          </button>
        </form>

        <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 font-medium hover:border-primary"
          >
            <Home className="h-3.5 w-3.5" /> Về Trang Chủ
          </Link>
          <Link
            to="/featured"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 font-medium hover:border-primary"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" /> Bảng Xếp Hạng
          </Link>
        </div>

        {novels.length > 0 && (
          <section className="mt-14 text-left">
            <h2 className="mb-4 text-lg font-bold">Truyện đề cử cho bạn</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {novels.slice(0, 4).map((novel) => (
                <NovelCard key={novel.id} novel={novel} />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-xl">
        <h1 className="text-xl font-bold text-foreground">Đã xảy ra lỗi tải trang</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Kết nối gián đoạn hoặc dữ liệu đang được đồng bộ. Vui lòng thử tải lại trang.
        </p>
        <div className="mt-6 flex justify-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-xl bg-gradient-brand px-4 py-2 text-xs font-bold text-primary-foreground"
          >
            Thử lại
          </button>
          <a
            href="/"
            className="rounded-xl border border-border bg-secondary px-4 py-2 text-xs font-semibold"
          >
            Về Trang Chủ
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: SITE_BRAND_FULL },
      { name: "description", content: SITE_TAGLINE },
      { name: "theme-color", content: "#171a24" },
      { name: "format-detection", content: "telephone=no" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "vi_VN" },
      { property: "og:url", content: SITE_URL },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Lora:ital,wght@0,400..700;1,400..700&family=Merriweather:ital,wght@0,400;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap",
      },
      { rel: "preconnect", href: "https://vmyrmzuiaavoyjtlzuae.supabase.co", crossOrigin: "" },
      { rel: "dns-prefetch", href: "https://vmyrmzuiaavoyjtlzuae.supabase.co" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
      { rel: "shortcut icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
    scripts: buildWebsiteJsonLd().map((schema) => ({
      type: "application/ld+json",
      children: JSON.stringify(schema),
    })),
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Outlet />
        <SiteFooter />
        <Toaster richColors position="top-right" theme="dark" />
      </AuthProvider>
    </QueryClientProvider>
  );
}

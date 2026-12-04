import { createFileRoute } from "@tanstack/react-router";
import { Mail, MessageSquare } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SeoBreadcrumbs } from "@/components/SeoBreadcrumbs";
import { buildBreadcrumbJsonLd, buildPageHead, SITE_DOMAIN, SITE_NAME } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () =>
    buildPageHead({
      title: `Liên Hệ Ban Quản Trị — ${SITE_NAME}`,
      description: `Liên hệ đội ngũ vận hành ${SITE_NAME} về tài khoản, xét duyệt quyền Tác giả / Dịch giả, góp ý tính năng hoặc vấn đề bản quyền.`,
      path: "/contact",
      jsonLd: buildBreadcrumbJsonLd([
        { name: "Trang chủ", path: "/" },
        { name: "Liên hệ", path: "/contact" },
      ]),
    }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-12">
        <SeoBreadcrumbs items={[{ label: "Liên hệ" }]} />
        <h1 className="text-3xl font-extrabold tracking-tight">Liên Hệ Ban Quản Trị</h1>
        <div className="space-y-4 rounded-3xl border border-border bg-card/70 p-6 text-sm leading-relaxed sm:p-8">
          <p className="text-muted-foreground">
            Mọi thắc mắc về tài khoản, xét duyệt quyền Tác giả / Dịch giả, báo lỗi chương truyện
            hoặc vấn đề bản quyền, vui lòng liên hệ với chúng tôi:
          </p>
          <div className="grid gap-4 pt-2 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-background/60 p-4">
              <Mail className="h-5 w-5 text-primary" />
              <p className="mt-2 font-bold">Email Hỗ Trợ</p>
              <p className="mt-0.5 text-xs text-muted-foreground">hotro@{SITE_DOMAIN}</p>
            </div>
            <div className="rounded-2xl border border-border bg-background/60 p-4">
              <MessageSquare className="h-5 w-5 text-accent" />
              <p className="mt-2 font-bold">Bản quyền & Hợp tác</p>
              <p className="mt-0.5 text-xs text-muted-foreground">banquyen@{SITE_DOMAIN}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

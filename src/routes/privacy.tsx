import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SeoBreadcrumbs } from "@/components/SeoBreadcrumbs";
import { buildPageHead, SITE_NAME } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () =>
    buildPageHead({
      title: `Chính Sách Bảo Mật — ${SITE_NAME}`,
      description: `Chính sách bảo vệ dữ liệu cá nhân, email và quyền riêng tư của độc giả tại ${SITE_NAME}.`,
      path: "/privacy",
    }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-12">
        <SeoBreadcrumbs items={[{ label: "Chính sách bảo mật" }]} />
        <h1 className="text-3xl font-extrabold tracking-tight">Chính Sách Bảo Mật</h1>
        <div className="space-y-4 rounded-3xl border border-border bg-card/70 p-6 text-sm leading-relaxed text-foreground/90 sm:p-8">
          <p>
            {SITE_NAME} bảo vệ nghiêm ngặt quyền riêng tư của độc giả. Địa chỉ email đăng ký tài
            khoản được phân quyền bảo mật cấp cột (Column-Level Security) trên cơ sở dữ liệu và
            không bao giờ bị hiển thị công khai.
          </p>
          <p>
            Dữ liệu Tủ truyện đánh dấu và Lịch sử đọc chỉ thuộc quyền truy cập riêng của chính tài
            khoản đăng nhập thông qua cơ chế Row-Level Security (RLS).
          </p>
        </div>
      </main>
    </div>
  );
}

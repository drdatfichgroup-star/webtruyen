import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SeoBreadcrumbs } from "@/components/SeoBreadcrumbs";
import { buildBreadcrumbJsonLd, buildPageHead, SITE_NAME } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () =>
    buildPageHead({
      title: `Giới Thiệu Nền Tảng Đọc Truyện Chữ — ${SITE_NAME}`,
      description: `Tìm hiểu về ${SITE_NAME} — nền tảng đọc truyện chữ trực tuyến miễn phí tối ưu trải nghiệm đọc và không gian sáng tác cho tác giả Việt.`,
      path: "/about",
      jsonLd: buildBreadcrumbJsonLd([
        { name: "Trang chủ", path: "/" },
        { name: "Giới thiệu", path: "/about" },
      ]),
    }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-12">
        <SeoBreadcrumbs items={[{ label: "Giới thiệu" }]} />
        <h1 className="text-3xl font-extrabold tracking-tight">Giới Thiệu Về {SITE_NAME}</h1>
        <div className="space-y-4 rounded-3xl border border-border bg-card/70 p-6 text-sm leading-relaxed text-foreground/90 sm:p-8">
          <p>
            <strong>{SITE_NAME}</strong> là nền tảng đọc và sáng tác truyện chữ trực tuyến được
            thiết kế tối ưu cho cộng đồng độc giả Việt Nam.
          </p>
          <p>
            Chúng tôi tập trung vào trải nghiệm đọc chữ chuẩn mực như trên máy đọc sách chuyên dụng:
            tuỳ chỉnh màu giấy Sepia dịu mắt, phông chữ văn học sắc nét, lưu tự động lịch sử đọc và
            đồng bộ Tủ truyện trên đám mây.
          </p>
          <p>
            Bên cạnh đó, hệ thống <strong>Studio Sáng Tác</strong> hỗ trợ các tác giả trẻ và nhóm
            dịch tự do đăng tải, quản lý quyển/chương, tự động thống kê số chữ và tương tác trực
            tiếp cùng độc giả.
          </p>
        </div>
      </main>
    </div>
  );
}

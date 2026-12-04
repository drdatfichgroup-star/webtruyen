import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SeoBreadcrumbs } from "@/components/SeoBreadcrumbs";
import { buildPageHead, SITE_NAME } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () =>
    buildPageHead({
      title: `Điều Khoản Sử Dụng — ${SITE_NAME}`,
      description: `Quy định và điều khoản sử dụng nền tảng đọc và đăng tải truyện chữ tại ${SITE_NAME}.`,
      path: "/terms",
    }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-12">
        <SeoBreadcrumbs items={[{ label: "Điều khoản sử dụng" }]} />
        <h1 className="text-3xl font-extrabold tracking-tight">Điều Khoản Sử Dụng</h1>
        <div className="space-y-4 rounded-3xl border border-border bg-card/70 p-6 text-sm leading-relaxed text-foreground/90 sm:p-8">
          <p>
            1. Độc giả sử dụng nền tảng {SITE_NAME} cam kết giao lưu văn minh, không đăng tải bình
            luận vi phạm pháp luật hoặc xúc phạm cá nhân/tổ chức.
          </p>
          <p>
            2. Tác giả và Dịch giả chịu trách nhiệm về nội dung tác phẩm do mình đăng tải trong
            Studio, tuyệt đối không đăng tải nội dung cấm hoặc sao chép trái phép công sức của nhóm
            dịch khác.
          </p>
          <p>
            3. Ban quản trị có quyền tạm ẩn hoặc gỡ bỏ các chương truyện và bình luận vi phạm tiêu
            chuẩn cộng đồng mà không cần báo trước.
          </p>
        </div>
      </main>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SeoBreadcrumbs } from "@/components/SeoBreadcrumbs";
import { buildPageHead, SITE_NAME } from "@/lib/seo";

export const Route = createFileRoute("/dmca")({
  head: () =>
    buildPageHead({
      title: `Bản Quyền & DMCA — ${SITE_NAME}`,
      description: `Chính sách bảo vệ quyền tác giả và quy trình tiếp nhận phản hồi bản quyền DMCA tại ${SITE_NAME}.`,
      path: "/dmca",
    }),
  component: DmcaPage,
});

function DmcaPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-12">
        <SeoBreadcrumbs items={[{ label: "Bản quyền & DMCA" }]} />
        <h1 className="text-3xl font-extrabold tracking-tight">Chính Sách Bản Quyền (DMCA)</h1>
        <div className="space-y-4 rounded-3xl border border-border bg-card/70 p-6 text-sm leading-relaxed text-foreground/90 sm:p-8">
          <p>
            {SITE_NAME} tôn trọng quyền sở hữu trí tuệ của các tác giả, nhà xuất bản và dịch giả.
          </p>
          <p>
            Nếu bạn là chủ sở hữu bản quyền của bất kỳ tác phẩm nào được thành viên đăng tải trên hệ
            thống và muốn yêu cầu gỡ bỏ hoặc ghi nhận nguồn chính thức, vui lòng gửi thông báo qua
            trang Liên hệ kèm đường dẫn tác phẩm. Chúng tôi sẽ xử lý trong vòng 24–48 giờ làm việc.
          </p>
        </div>
      </main>
    </div>
  );
}

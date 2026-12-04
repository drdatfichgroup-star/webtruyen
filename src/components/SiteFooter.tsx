import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { NOVEL_GENRES, SITE_NAME, SITE_TAGLINE } from "@/lib/seo";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border/70 bg-card/40">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-brand text-primary-foreground">
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">{SITE_NAME}</span>
          </Link>
          <p className="text-xs leading-relaxed text-muted-foreground">{SITE_TAGLINE}</p>
        </div>

        <div>
          <h3 className="text-xs font-bold tracking-wider text-foreground uppercase">Khám phá</h3>
          <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
            <li>
              <Link to="/latest" className="hover:text-primary">
                Truyện mới cập nhật
              </Link>
            </li>
            <li>
              <Link to="/featured" className="hover:text-primary">
                Bảng xếp hạng & Đề cử
              </Link>
            </li>
            <li>
              <Link to="/bookmarks" className="hover:text-primary">
                Tủ truyện & Lịch sử đọc
              </Link>
            </li>
            <li>
              <Link to="/apply" className="hover:text-primary">
                Đăng ký Tác giả / Dịch giả
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold tracking-wider text-foreground uppercase">Thể loại</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {NOVEL_GENRES.slice(0, 10).map((g) => (
              <Link
                key={g.slug}
                to="/genre/$slug"
                params={{ slug: g.slug }}
                className="rounded-md border border-border/70 bg-background/60 px-2 py-1 text-[11px] text-muted-foreground transition hover:border-primary/40 hover:text-primary"
              >
                {g.name}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold tracking-wider text-foreground uppercase">Thông tin</h3>
          <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
            <li>
              <Link to="/about" className="hover:text-primary">
                Giới thiệu nền tảng
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-primary">
                Điều khoản sử dụng
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-primary">
                Chính sách bảo mật
              </Link>
            </li>
            <li>
              <Link to="/dmca" className="hover:text-primary">
                Bản quyền & DMCA
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-primary">
                Liên hệ hỗ trợ
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/60 py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {SITE_NAME}. Nền tảng đọc truyện chữ trực tuyến tối ưu trải
        nghiệm độc giả Việt.
      </div>
    </footer>
  );
}

import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BookMarked,
  BookOpen,
  ChevronDown,
  Compass,
  Database,
  Feather,
  Flame,
  LogIn,
  LogOut,
  Menu,
  Search,
  Shield,
  UserCheck,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useNovelsStatus } from "@/lib/novels-store";
import { NOVEL_GENRES, SITE_NAME } from "@/lib/seo";

export function SiteHeader() {
  const { user, profile, isAdmin, isContributor, signOut } = useAuth();
  const { missingSchema } = useNovelsStatus();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [genreOpen, setGenreOpen] = useState(false);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    navigate({ to: "/latest", search: q ? { q } : {} });
    setMobileOpen(false);
  }

  return (
    <>
      {missingSchema && (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-xs text-amber-200">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Database className="h-3.5 w-3.5 text-amber-400" />
            Đang hiển thị dữ liệu mẫu tạm thời — hãy chạy file{" "}
            <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-amber-300">
              supabase/schema_full.sql
            </code>{" "}
            trong Supabase SQL Editor (`vmyrmzuiaavoyjtlzuae`) để kích hoạt toàn bộ bảng dữ liệu &
            đăng truyện thực tế.
          </span>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          {/* Logo */}
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow">
                <BookOpen className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <span className="block text-base font-extrabold tracking-tight text-foreground">
                  {SITE_NAME}
                </span>
                <span className="hidden text-[10px] font-medium tracking-wider text-muted-foreground uppercase sm:block">
                  Truyện Chữ Online
                </span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden items-center gap-1 text-sm font-medium lg:flex">
              <Link
                to="/latest"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground [&.active]:text-primary"
              >
                <Compass className="h-4 w-4" /> Kho Truyện
              </Link>

              <div
                className="relative"
                onMouseEnter={() => setGenreOpen(true)}
                onMouseLeave={() => setGenreOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setGenreOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                >
                  Thể Loại <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {genreOpen && (
                  <div className="absolute top-full left-0 w-80 pt-1.5">
                    <div className="grid grid-cols-2 gap-1 rounded-2xl border border-border bg-popover p-3 shadow-2xl">
                      {NOVEL_GENRES.map((g) => (
                        <Link
                          key={g.slug}
                          to="/genre/$slug"
                          params={{ slug: g.slug }}
                          onClick={() => setGenreOpen(false)}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-primary"
                        >
                          {g.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/featured"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground [&.active]:text-primary"
              >
                <Flame className="h-4 w-4 text-amber-400" /> Bảng Xếp Hạng
              </Link>

              <Link
                to="/bookmarks"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground [&.active]:text-primary"
              >
                <BookMarked className="h-4 w-4" /> Tủ Truyện
              </Link>
            </nav>
          </div>

          {/* Search + Actions */}
          <div className="flex items-center gap-2.5">
            <form
              onSubmit={handleSearch}
              className="hidden items-center rounded-full border border-border bg-secondary/60 px-3 py-1.5 focus-within:border-primary md:flex"
            >
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tên truyện, tác giả..."
                className="w-44 bg-transparent px-2 text-xs text-foreground outline-none placeholder:text-muted-foreground xl:w-56"
              />
            </form>

            {isContributor ? (
              <Link
                to="/admin"
                className="hidden items-center gap-1.5 rounded-full border border-primary/40 bg-primary/15 px-3.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/25 sm:inline-flex"
              >
                <Feather className="h-3.5 w-3.5" /> Studio Đăng Truyện
              </Link>
            ) : (
              user && (
                <Link
                  to="/apply"
                  className="hidden items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-primary/40 hover:text-foreground sm:inline-flex"
                >
                  <Feather className="h-3.5 w-3.5 text-primary" /> Đăng ký Tác giả
                </Link>
              )
            )}

            {isAdmin && (
              <Link
                to="/admin-applications"
                title="Duyệt đơn Tác giả"
                className="hidden rounded-full border border-border bg-secondary/70 p-2 text-muted-foreground transition hover:border-primary/40 hover:text-primary sm:inline-flex"
              >
                <Shield className="h-4 w-4" />
              </Link>
            )}

            {user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium">
                  <UserCheck className="h-3.5 w-3.5 text-primary" />
                  <span className="max-w-28 truncate">
                    {profile?.display_name || user.email?.split("@")[0] || "Độc giả"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => signOut()}
                  title="Đăng xuất"
                  className="rounded-full border border-border bg-card p-2 text-muted-foreground transition hover:border-destructive/50 hover:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden items-center gap-1.5 rounded-full bg-gradient-brand px-4 py-2 text-xs font-bold text-primary-foreground shadow-glow transition hover:opacity-95 sm:inline-flex"
              >
                <LogIn className="h-3.5 w-3.5" /> Đăng nhập
              </Link>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Mở menu"
              className="rounded-xl border border-border bg-card p-2 text-foreground lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-border bg-card/95 px-4 py-4 backdrop-blur-xl lg:hidden">
            <form
              onSubmit={handleSearch}
              className="mb-4 flex items-center rounded-xl border border-border bg-background px-3 py-2"
            >
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tên truyện, tác giả..."
                className="flex-1 bg-transparent px-2 text-sm outline-none"
              />
            </form>

            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-secondary/70 px-3 py-2.5"
              >
                Trang chủ
              </Link>
              <Link
                to="/latest"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-secondary/70 px-3 py-2.5"
              >
                Kho Truyện
              </Link>
              <Link
                to="/featured"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-secondary/70 px-3 py-2.5"
              >
                Bảng Xếp Hạng
              </Link>
              <Link
                to="/bookmarks"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-secondary/70 px-3 py-2.5"
              >
                Tủ Truyện
              </Link>
              {isContributor ? (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="col-span-2 rounded-xl border border-primary/40 bg-primary/15 px-3 py-2.5 text-center font-semibold text-primary"
                >
                  Studio Đăng Truyện
                </Link>
              ) : (
                user && (
                  <Link
                    to="/apply"
                    onClick={() => setMobileOpen(false)}
                    className="col-span-2 rounded-xl border border-border bg-secondary px-3 py-2.5 text-center"
                  >
                    Đăng ký làm Tác giả / Dịch giả
                  </Link>
                )
              )}
              {isAdmin && (
                <Link
                  to="/admin-applications"
                  onClick={() => setMobileOpen(false)}
                  className="col-span-2 rounded-xl border border-border bg-secondary px-3 py-2.5 text-center"
                >
                  Quản lý đơn Tác giả
                </Link>
              )}
            </div>

            <div className="mt-4 border-t border-border pt-3">
              <p className="mb-2 text-xs font-semibold text-muted-foreground uppercase">
                Thể loại nổi bật
              </p>
              <div className="flex flex-wrap gap-1.5">
                {NOVEL_GENRES.slice(0, 10).map((g) => (
                  <Link
                    key={g.slug}
                    to="/genre/$slug"
                    params={{ slug: g.slug }}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground"
                  >
                    {g.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-4 border-t border-border pt-3">
              {user ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    Xin chào,{" "}
                    <strong className="text-foreground">
                      {profile?.display_name || user.email}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      signOut();
                      setMobileOpen(false);
                    }}
                    className="rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive"
                  >
                    Đăng xuất
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block w-full rounded-xl bg-gradient-brand py-2.5 text-center text-sm font-bold text-primary-foreground"
                >
                  Đăng nhập / Đăng ký
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}

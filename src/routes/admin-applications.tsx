import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Shield, X } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { SITE_NAME } from "@/lib/seo";
import { formatRelativeTime } from "@/lib/slug";

export const Route = createFileRoute("/admin-applications")({
  head: () => ({
    meta: [
      { title: `Duyệt Đơn Tác Giả — ${SITE_NAME}` },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminApplicationsPage,
});

function AdminApplicationsPage() {
  const { user, loading, isAdmin } = useAuth();
  const [apps, setApps] = useState<any[]>([]);
  const [emails, setEmails] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadApps() {
    const { data, error } = await supabase
      .from("contributor_applications")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(error.message);
      return;
    }
    const list = data ?? [];
    setApps(list);

    const ids = list.map((a) => a.user_id);
    if (ids.length > 0) {
      const { data: emailRows } = await supabase.rpc("get_profile_emails", { _ids: ids });
      if (Array.isArray(emailRows)) {
        setEmails(Object.fromEntries(emailRows.map((r: any) => [r.id, r.email])));
      }
    }
  }

  useEffect(() => {
    if (isAdmin) loadApps();
  }, [isAdmin]);

  async function updateStatus(id: string, status: "approved" | "rejected") {
    if (!user) return;
    setBusyId(id);
    const { error } = await supabase
      .from("contributor_applications")
      .update({ status, reviewed_by: user.id })
      .eq("id", id);
    setBusyId(null);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(status === "approved" ? "Đã duyệt quyền Tác giả!" : "Đã từ chối đơn");
    loadApps();
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary uppercase">
              <Shield className="h-3.5 w-3.5" /> Quản Trị Hệ Thống
            </span>
            <h1 className="mt-1 text-2xl font-extrabold">Xét Duyệt Đơn Đăng Ký Tác Giả</h1>
          </div>
          <Link
            to="/admin"
            className="rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold hover:border-primary"
          >
            ← Quay lại Studio
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Đang tải...</p>
        ) : !isAdmin ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Trang này chỉ dành cho Quản trị viên.
          </div>
        ) : apps.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/40 p-12 text-center text-sm text-muted-foreground">
            Hiện chưa có đơn đăng ký Tác giả nào.
          </div>
        ) : (
          <div className="space-y-4">
            {apps.map((app) => (
              <div
                key={app.id}
                className="rounded-2xl border border-border bg-card/70 p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold">{app.pen_name}</h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          app.status === "approved"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : app.status === "rejected"
                              ? "bg-destructive/20 text-destructive"
                              : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {app.status === "approved"
                          ? "Đã duyệt"
                          : app.status === "rejected"
                            ? "Từ chối"
                            : "Chờ duyệt"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Email: {emails[app.user_id] || app.user_id} · Gửi{" "}
                      {formatRelativeTime(app.created_at)}
                    </p>
                  </div>

                  {app.status === "pending" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === app.id}
                        onClick={() => updateStatus(app.id, "approved")}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-bold text-stone-950 hover:opacity-90"
                      >
                        <Check className="h-3.5 w-3.5" /> Duyệt
                      </button>
                      <button
                        type="button"
                        disabled={busyId === app.id}
                        onClick={() => updateStatus(app.id, "rejected")}
                        className="inline-flex items-center gap-1 rounded-full border border-destructive/40 px-4 py-1.5 text-xs font-bold text-destructive hover:bg-destructive/10"
                      >
                        <X className="h-3.5 w-3.5" /> Từ chối
                      </button>
                    </div>
                  )}
                </div>

                <p className="mt-3 rounded-xl bg-background/60 p-3.5 text-sm leading-relaxed whitespace-pre-wrap">
                  {app.reason}
                </p>

                {app.sample_link && (
                  <p className="mt-2 text-xs">
                    Tác phẩm mẫu:{" "}
                    <a
                      href={app.sample_link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                    >
                      {app.sample_link}
                    </a>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

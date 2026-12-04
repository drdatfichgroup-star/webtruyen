export function slugify(input: string): string {
  return (input || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const slugifyGenre = slugify;

export const UUID_RE = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export function isUUID(input: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    (input || "").trim(),
  );
}

/** Extract UUID from SEO slug like "van-co-kiem-ton-<uuid>" */
export function extractId(param: string): string {
  const m = (param || "").match(UUID_RE);
  return m ? m[1] : param;
}

/** Build SEO permalink segment: "ten-truyen-<uuid>" */
export function buildSlugId(title: string | null | undefined, id: string): string {
  const s = slugify(title || "");
  return s ? `${s}-${id}` : id;
}

export function countWords(text: string): number {
  const cleaned = (text || "").trim().replace(/\s+/g, " ");
  if (!cleaned) return 0;
  return cleaned.split(" ").length;
}

export function formatCompactNumber(n: number | null | undefined): string {
  const val = Number(n || 0);
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(val);
}

export function formatRelativeTime(input: string | number | Date | null | undefined): string {
  if (!input) return "Vừa xong";
  const ts = typeof input === "number" ? input : new Date(input).getTime();
  if (Number.isNaN(ts)) return "Vừa xong";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Vừa xong";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;
  return new Date(ts).toLocaleDateString("vi-VN");
}

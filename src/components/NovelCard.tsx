import { Link } from "@tanstack/react-router";
import { BookOpen, Clock, Eye, Sparkles, User } from "lucide-react";
import type { Novel } from "@/lib/novels-store";
import { NovelCover } from "@/components/NovelCover";
import { buildSlugId, formatCompactNumber, formatRelativeTime } from "@/lib/slug";
import { NOVEL_STATUS_LABELS } from "@/lib/seo";

export function NovelCard({ novel }: { novel: Novel }) {
  const slugId = buildSlugId(novel.title, novel.id);
  const statusLabel = NOVEL_STATUS_LABELS[novel.status] || "Đang ra";

  return (
    <Link
      to="/novel/$novelId"
      params={{ novelId: slugId }}
      className="group hover-lift flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card/70 transition hover:border-primary/50"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-secondary">
        <NovelCover
          url={novel.coverUrl}
          title={novel.title}
          author={novel.author}
          className="transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-md ${
              novel.status === "completed"
                ? "bg-emerald-500/85 text-white"
                : "bg-black/65 text-amber-300 border border-amber-400/30"
            }`}
          >
            {statusLabel}
          </span>
          {novel.featured && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/90 px-2 py-0.5 text-[10px] font-bold text-stone-950">
              <Sparkles className="h-2.5 w-2.5" /> Đề cử
            </span>
          )}
        </div>

        <div className="absolute right-2.5 bottom-2.5 left-2.5 flex items-center justify-between text-[11px] text-white/90">
          <span className="inline-flex items-center gap-1 font-medium">
            <BookOpen className="h-3 w-3 text-amber-400" />
            {novel.chapterCount} chương
          </span>
          <span className="inline-flex items-center gap-1 text-white/75">
            <Eye className="h-3 w-3" />
            {formatCompactNumber(novel.views)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
        <div>
          <h3 className="line-clamp-2 text-sm leading-snug font-bold text-foreground transition-colors group-hover:text-primary">
            {novel.title}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <User className="h-3 w-3 shrink-0" />
            <span className="line-clamp-1">{novel.author}</span>
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
          {novel.genres[0] ? (
            <span className="truncate rounded-md bg-secondary px-2 py-0.5 font-medium text-secondary-foreground">
              {novel.genres[0]}
            </span>
          ) : (
            <span>Truyện chữ</span>
          )}
          <span className="inline-flex shrink-0 items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatRelativeTime(novel.latestChapterAt)}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function NovelRowCard({ novel, rank }: { novel: Novel; rank?: number }) {
  const slugId = buildSlugId(novel.title, novel.id);
  const statusLabel = NOVEL_STATUS_LABELS[novel.status] || "Đang ra";

  return (
    <Link
      to="/novel/$novelId"
      params={{ novelId: slugId }}
      className="group flex gap-3.5 rounded-2xl border border-border/70 bg-card/60 p-3 transition hover:border-primary/45 hover:bg-card"
    >
      {typeof rank === "number" && (
        <div
          className={`flex h-7 w-7 shrink-0 items-center justify-center self-center rounded-lg text-xs font-extrabold ${
            rank === 1
              ? "bg-amber-400 text-stone-950"
              : rank === 2
                ? "bg-slate-300 text-stone-950"
                : rank === 3
                  ? "bg-amber-700 text-amber-50"
                  : "bg-secondary text-muted-foreground"
          }`}
        >
          {rank}
        </div>
      )}

      <div className="aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-secondary sm:w-20">
        <NovelCover
          url={novel.coverUrl}
          title={novel.title}
          author={novel.author}
          className="transition duration-300 group-hover:scale-105"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-sm font-bold text-foreground group-hover:text-primary sm:text-base">
              {novel.title}
            </h3>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                novel.status === "completed"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              {statusLabel}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{novel.author}</p>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground/90">
            {novel.synopsis.replace(/[#>*_`]/g, "")}
          </p>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          {novel.genres.slice(0, 2).map((g) => (
            <span
              key={g}
              className="rounded bg-secondary/80 px-1.5 py-0.5 font-medium text-foreground/85"
            >
              {g}
            </span>
          ))}
          <span>{novel.chapterCount} chương</span>
          <span>{formatCompactNumber(novel.views)} lượt đọc</span>
          <span className="ml-auto">{formatRelativeTime(novel.latestChapterAt)}</span>
        </div>
      </div>
    </Link>
  );
}

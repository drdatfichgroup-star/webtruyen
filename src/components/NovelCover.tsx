import { useState } from "react";
import { BookOpen } from "lucide-react";

type NovelCoverProps = {
  url?: string | null;
  title: string;
  author?: string;
  priority?: boolean;
  className?: string;
};

const PALETTES = [
  "from-amber-900/90 via-stone-900 to-slate-950",
  "from-emerald-900/90 via-teal-950 to-slate-950",
  "from-indigo-900/90 via-slate-900 to-zinc-950",
  "from-rose-900/85 via-stone-900 to-neutral-950",
  "from-cyan-900/85 via-slate-900 to-zinc-950",
];

function hashIndex(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h % PALETTES.length;
}

export function NovelCover({
  url,
  title,
  author,
  priority = false,
  className = "",
}: NovelCoverProps) {
  const [failed, setFailed] = useState(false);
  const bg = PALETTES[hashIndex(title || "novel")];
  const altText = author
    ? `Ảnh bìa truyện chữ ${title} — Tác giả ${author}`
    : `Ảnh bìa truyện chữ ${title}`;

  if (url && !failed) {
    return (
      <img
        src={url}
        alt={altText}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : "auto"}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={altText}
      className={`flex h-full w-full flex-col justify-between bg-gradient-to-br ${bg} p-4 text-left select-none ${className}`}
    >
      <div className="flex items-center justify-between text-amber-300/70">
        <BookOpen className="h-4 w-4" />
        <span className="text-[10px] font-semibold tracking-widest uppercase">Truyện Chữ</span>
      </div>
      <div className="my-auto border-y border-amber-200/20 py-3">
        <p className="line-clamp-3 font-serif text-sm leading-snug font-bold text-amber-50">
          {title}
        </p>
      </div>
      {author && (
        <p className="line-clamp-1 text-[11px] font-medium text-amber-200/75">{author}</p>
      )}
    </div>
  );
}

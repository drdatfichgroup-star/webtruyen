import { SITE_NAME } from "@/lib/seo";

type BrandLogoProps = {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  showWordmark?: boolean;
  className?: string;
};

export function BrandLogo({
  size = "md",
  showSubtitle = true,
  showWordmark = true,
  className = "",
}: BrandLogoProps) {
  const iconDim =
    size === "sm" ? "h-8 w-8" : size === "lg" ? "h-11 w-11" : "h-9 w-9 sm:h-10 sm:w-10";
  const titleSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-base sm:text-lg";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`relative flex ${iconDim} shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-400/40 bg-[#151822] shadow-glow`}
      >
        <img
          src="/logo.png"
          alt={`Biểu tượng ${SITE_NAME}`}
          width={80}
          height={80}
          decoding="async"
          className="h-full w-full object-cover"
        />
      </span>

      {showWordmark && (
        <span className="leading-tight">
          <span className={`block ${titleSize} font-extrabold tracking-tight text-foreground`}>
            <span className="text-gradient-brand">Mê Truyện</span> <span>Các</span>
          </span>
          {showSubtitle && (
            <span className="hidden text-[10px] font-semibold tracking-widest text-muted-foreground uppercase sm:block">
              Truyện Chữ Online
            </span>
          )}
        </span>
      )}
    </span>
  );
}

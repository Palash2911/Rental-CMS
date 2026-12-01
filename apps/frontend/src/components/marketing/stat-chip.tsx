import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

type StatChipProps = {
  /** An optional icon tile on the left; pass the tile, sized and coloured. */
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Offsets the bob so several chips do not move in step, in seconds. */
  bobDelay?: number;
  className?: string;
};

/** A glass chip with an optional icon, a title and a subtitle, bobbing gently every 6 seconds. */
export function StatChip({ icon, title, subtitle, bobDelay = 0, className }: StatChipProps) {
  const style: CSSProperties = { animationDelay: `${-bobDelay}s` };

  return (
    <div
      className={cn("glass flex animate-bob items-center gap-3 rounded-16 py-2.5 pr-4 pl-2.5", className)}
      style={style}
    >
      {icon}
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{title}</p>
        {subtitle ? <p className="text-xs text-ink-muted tabular-nums">{subtitle}</p> : null}
      </div>
    </div>
  );
}

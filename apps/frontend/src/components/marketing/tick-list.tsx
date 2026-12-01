import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

type TickListProps = {
  items: readonly string[];
  /** "ink" ticks for light backgrounds, "muted" (light grey) for the charcoal card. */
  tone?: "ink" | "muted";
  className?: string;
  itemClassName?: string;
};

/** A list with a check mark before each item. Ticks are never blue. */
export function TickList({ items, tone = "ink", className, itemClassName }: TickListProps) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item} className={cn("flex items-center gap-2", itemClassName)}>
          <Check
            aria-hidden="true"
            className={cn("size-4 shrink-0", tone === "ink" ? "text-ink" : "text-on-dark-muted")}
            strokeWidth={2.25}
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

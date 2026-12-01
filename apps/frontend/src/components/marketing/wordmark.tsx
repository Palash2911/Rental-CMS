import Link from "next/link";
import { cn } from "@/lib/utils";
import { site } from "@/config/site";

type WordmarkProps = {
  /** Links to the home page unless false. */
  href?: string | false;
  className?: string;
};

/** The "Rentara" wordmark in Space Grotesk. */
export function Wordmark({ href = "/", className }: WordmarkProps) {
  const classes = cn("heading inline-flex min-h-11 items-center text-xl font-semibold", className);

  if (href === false) {
    return <span className={classes}>{site.name}</span>;
  }

  return (
    <Link href={href} className={cn(classes, "rounded-full")} aria-label={`${site.name} home`}>
      {site.name}
    </Link>
  );
}

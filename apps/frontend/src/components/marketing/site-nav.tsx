import Link from "next/link";
import { Wordmark } from "@/components/marketing/wordmark";

const LINKS = [
  { href: "/#tour", label: "Product tour" },
  { href: "/#about", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
] as const;

/**
 * The sticky glass pill at the top of every marketing page. Section links show from 960px;
 * "Log in" from 760px; below that only the wordmark and the trial button remain.
 */
export function SiteNav() {
  return (
    <header className="sticky top-3 z-50 px-3">
      <nav
        aria-label="Main"
        className="glass mx-auto flex max-w-[1200px] items-center justify-between gap-4 rounded-full py-1.5 pr-1.5 pl-5"
      >
        <Wordmark />
        <ul className="hidden items-center gap-1 min-[960px]:flex">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-medium text-ink-soft transition-colors hover:text-accent"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1">
          <Link
            href="/login"
            className="hidden min-h-11 items-center rounded-full px-4 text-sm font-medium text-ink-soft transition-colors hover:text-accent min-[760px]:inline-flex"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-medium text-on-dark transition-colors hover:bg-ink-soft"
          >
            Start free trial
          </Link>
        </div>
      </nav>
    </header>
  );
}

import Link from "next/link";
import { SlideButton } from "@/components/marketing/slide-button";
import { Wordmark } from "@/components/marketing/wordmark";
import { site } from "@/config/site";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/#tour", label: "Product tour" },
      { href: "/#about", label: "How it works" },
      { href: "/#pricing", label: "Pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/contact", label: "Contact" },
      { href: "/contact", label: "Enterprise" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Log in" },
      { href: "/signup", label: "Sign up" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
] as const;

// One wave period is 1440 units wide and the path holds two, so sliding it left by half loops
// with no seam: the curve's height and slope match at 0, 1440 and 2880.
const WAVE_PATH =
  "M0,40 C240,10 480,10 720,40 C960,70 1200,70 1440,40 C1680,10 1920,10 2160,40 C2400,70 2640,70 2880,40 L2880,90 L0,90 Z";

/** The charcoal footer panel with links, a sliding cream wave and the large wordmark. */
export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="px-3 pt-24 pb-3">
      <div className="mx-auto max-w-[1240px] overflow-hidden rounded-28 bg-ink text-on-dark">
        <div className="px-6 pt-12 sm:px-10 lg:px-14">
          <div className="flex flex-col gap-6 border-b border-white/10 pb-10 md:flex-row md:items-center md:justify-between">
            <div className="max-w-sm">
              <Wordmark className="text-2xl text-on-dark" />
              <p className="mt-2 text-on-dark-muted">{site.footerTagline}</p>
            </div>
            <SlideButton href="/signup">Start your {site.trialDays}-day trial</SlideButton>
          </div>
          <div className="grid grid-cols-2 gap-8 py-10 sm:grid-cols-4">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <h2 className="text-sm font-semibold text-on-dark">{column.title}</h2>
                <ul className="mt-2">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-11 items-center text-sm text-on-dark-muted transition-colors hover:text-on-dark"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="relative h-[60px] overflow-hidden">
          <svg
            className="absolute bottom-0 left-0 h-full w-[200%] animate-wave"
            viewBox="0 0 2880 90"
            preserveAspectRatio="none"
          >
            <path d={WAVE_PATH} className="fill-canvas" />
          </svg>
        </div>
        <div className="-mt-px bg-canvas px-6 pb-6 text-ink sm:px-10 lg:px-14">
          <p
            aria-hidden="true"
            className="heading text-center leading-none text-ink select-none"
            style={{ fontSize: "clamp(56px, 14vw, 128px)" }}
          >
            {site.name}
          </p>
          <div className="mt-8 flex flex-col items-center justify-between gap-2 text-sm text-ink-muted sm:flex-row">
            <p>
              © {year} {site.name}
            </p>
            <p>Prices in AUD, GST included</p>
            <a href="#top" className="inline-flex min-h-11 items-center transition-colors hover:text-accent">
              Back to top
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

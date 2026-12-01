import Link from "next/link";
import { Play, Wrench } from "lucide-react";
import { HouseTurntable } from "@/components/marketing/house-turntable";
import { SlideButton } from "@/components/marketing/slide-button";
import { StatChip } from "@/components/marketing/stat-chip";
import { TickList } from "@/components/marketing/tick-list";
import { Typewriter } from "@/components/marketing/typewriter";
import { site } from "@/config/site";

const AUDIENCES = ["rental agents.", "landlords.", "property managers.", "small agencies."] as const;

export function Hero() {
  return (
    <section id="top" className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pt-14 pb-10 min-[900px]:grid-cols-2 min-[900px]:pt-20">
      <div>
        <p className="card inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium text-ink-soft">
          <span aria-hidden="true" className="size-2 rounded-full bg-success" />
          For rental agents and landlords
        </p>
        <h1 className="heading mt-6 text-ink" style={{ fontSize: "clamp(38px, 5.2vw, 60px)", lineHeight: 1.05 }}>
          {site.tagline}
        </h1>
        <p className="mt-5 max-w-[34rem] text-lg text-ink-muted">{site.description}</p>
        <p className="mt-4 min-h-[1.75rem] text-lg text-ink-muted">
          <Typewriter
            prefix="Built for "
            words={AUDIENCES}
            sentence="Built for rental agents, landlords, property managers and small agencies."
          />
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <SlideButton href="/signup">Start free trial</SlideButton>
          <Link
            href="#tour"
            className="card inline-flex h-[52px] items-center gap-3 rounded-full pr-5 pl-1.5 font-medium text-ink transition-colors hover:text-accent"
          >
            <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-ink text-on-dark">
              <Play className="size-4 translate-x-px fill-current" />
            </span>
            Watch the tour
          </Link>
        </div>
        <TickList
          items={[`${site.trialDays}-day free trial`, "Tenants join free", "Cancel anytime"]}
          className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft"
        />
      </div>

      {/* Illustrates the product; the same facts are in the copy, so it is hidden from assistive technology. */}
      <div aria-hidden="true" className="relative h-[380px] min-[900px]:h-[540px]">
        <HouseTurntable scale={0.8} className="absolute inset-0 min-[900px]:hidden" />
        <HouseTurntable scale={1.15} className="absolute inset-0 hidden min-[900px]:flex" />
        <StatChip
          className="absolute top-[6%] left-0 sm:left-[4%]"
          icon={
            <span className="flex size-9 items-center justify-center rounded-12 bg-danger-soft text-danger">
              <Wrench className="size-4" />
            </span>
          }
          title="2 urgent issues"
          subtitle="Leaking tap, broken heater"
        />
        <StatChip
          className="absolute top-[42%] right-0 sm:right-[2%]"
          bobDelay={2}
          title="Rent received"
          subtitle="A$1,450.00"
        />
        <StatChip
          className="absolute bottom-[6%] left-[6%]"
          bobDelay={4}
          title={
            <>
              Lease ends in <span className="text-warning">30 days</span>
            </>
          }
        />
      </div>
    </section>
  );
}

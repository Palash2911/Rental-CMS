"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import { TickList } from "@/components/marketing/tick-list";
import { cn } from "@/lib/utils";
import { formatPlanPrice, plans, site, type BillingInterval, type Plan } from "@/config/site";

const INTERVALS: readonly { value: BillingInterval; label: string }[] = [
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly, save 8%" },
];

export function Pricing() {
  const [interval, setBillingInterval] = useState<BillingInterval>("month");

  return (
    <section id="pricing" className="mx-auto max-w-[1200px] px-5 py-20">
      <div className="text-center">
        <p className="text-sm font-medium text-ink-muted">Pricing</p>
        <h2 className="heading mt-3 text-ink" style={{ fontSize: "clamp(30px, 4vw, 44px)", lineHeight: 1.1 }}>
          Pay for the tenants you manage
        </h2>
        <p className="mt-3 text-lg text-ink-muted">
          Every plan has every feature. {site.trialDays}-day free trial, cancel anytime. AUD, GST included.
        </p>
        <IntervalToggle value={interval} onChange={setBillingInterval} />
      </div>
      <ul className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-4">
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} interval={interval} />
        ))}
      </ul>
    </section>
  );
}

/** Monthly or yearly: a radiogroup with arrow-key support and one tab stop. */
function IntervalToggle({ value, onChange }: { value: BillingInterval; onChange: (next: BillingInterval) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
    const backward = event.key === "ArrowLeft" || event.key === "ArrowUp";
    if (!forward && !backward) return;

    event.preventDefault();
    const next = (index + (forward ? 1 : -1) + INTERVALS.length) % INTERVALS.length;
    const option = INTERVALS[next];
    if (!option) return;
    onChange(option.value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label="Billing period"
      className="card mt-8 inline-flex rounded-full p-1"
    >
      {INTERVALS.map((option, index) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "min-h-11 rounded-full px-5 text-sm font-medium transition-colors",
              checked ? "bg-ink text-on-dark" : "text-ink-soft hover:text-accent",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function PlanCard({ plan, interval }: { plan: Plan; interval: BillingInterval }) {
  const dark = plan.mostPopular;
  const amount = plan.amounts?.[interval];

  return (
    <li
      className={cn(
        "flex flex-col rounded-28 p-7",
        dark ? "bg-ink text-on-dark shadow-raised" : "card text-ink",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="heading text-xl">{plan.name}</h3>
        {dark ? (
          <span className="rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-on-dark">Most popular</span>
        ) : null}
      </div>
      <p className={cn("mt-1 text-sm", dark ? "text-on-dark-muted" : "text-ink-muted")}>{plan.tenantLimitLabel}</p>
      <p className="mt-6 flex items-baseline gap-2">
        {amount === undefined ? (
          <span className="heading text-[46px] leading-none">Custom</span>
        ) : (
          <>
            <span className="heading text-[46px] leading-none tabular-nums">{formatPlanPrice(amount)}</span>
            <span className={cn("text-sm", dark ? "text-on-dark-muted" : "text-ink-muted")}>
              {interval === "month" ? "per month" : "per year"}
            </span>
          </>
        )}
      </p>
      <TickList
        items={plan.features}
        tone={dark ? "muted" : "ink"}
        className={cn("mt-6 mb-8 space-y-2.5 text-sm", dark ? "text-on-dark" : "text-ink-soft")}
      />
      <PlanAction plan={plan} />
    </li>
  );
}

function PlanAction({ plan }: { plan: Plan }) {
  const enterprise = plan.amounts === null;
  const href = enterprise ? "/contact" : "/signup";
  const label = enterprise ? "Contact us" : "Start free trial";

  return (
    <Link
      href={href}
      className={cn(
        "mt-auto inline-flex min-h-12 items-center justify-center rounded-full px-5 font-medium transition-colors",
        plan.mostPopular
          ? "bg-accent text-white hover:bg-accent-hover"
          : "border border-ink/20 text-ink hover:border-accent hover:text-accent",
      )}
    >
      {label}
      <span className="sr-only">, {plan.name} plan</span>
    </Link>
  );
}

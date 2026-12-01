const STEPS = [
  {
    number: "01",
    title: "Add your houses",
    body: "Name, address and how many tenants each one holds. Each house becomes a model on your dashboard.",
  },
  {
    number: "02",
    title: "Invite tenants by email",
    body: "They accept with the same email, and their lease dates come from your invitation.",
  },
  {
    number: "03",
    title: "Run the day-to-day",
    body: "Receipts with files, repair issues, leave requests and notice, with what is urgent always on top.",
  },
] as const;

export function HowItWorks() {
  return (
    <section id="about" className="mx-auto max-w-[1200px] px-5 py-20">
      <p className="text-sm font-medium text-ink-muted">How it works</p>
      <h2 className="heading mt-3 max-w-[40rem] text-ink" style={{ fontSize: "clamp(30px, 4vw, 44px)", lineHeight: 1.1 }}>
        Set up once. The day-to-day takes care of itself.
      </h2>
      <ol className="mt-12 grid gap-4 md:grid-cols-3">
        {STEPS.map((step) => (
          <li
            key={step.number}
            className="group rounded-24 border border-transparent p-6 transition-[transform,background-color,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1.5 hover:card focus-within:-translate-y-1.5 focus-within:card"
          >
            <span
              aria-hidden="true"
              className="block h-0.5 w-6 bg-ink transition-[width] duration-300 ease-out group-hover:w-full group-focus-within:w-full"
            />
            <p className="mt-5 text-sm font-medium text-ink-muted tabular-nums">{step.number}</p>
            <h3 className="heading mt-2 text-xl text-ink">{step.title}</h3>
            <p className="mt-2 text-ink-muted">{step.body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-12 border-t border-line pt-6 text-ink-soft">
        Tenants never pay. They log receipts, raise issues and export their records for free. Bring your team too:
        up to 10 people per business.
      </p>
    </section>
  );
}

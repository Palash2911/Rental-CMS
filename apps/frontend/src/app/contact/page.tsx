import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { Clock, Mail } from "lucide-react";
import { ContactForm } from "@/components/marketing/contact/contact-form";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteNav } from "@/components/marketing/site-nav";
import { site } from "@/config/site";

const DESCRIPTION =
  "Questions about plans, help with your account, or more than 80 tenants to manage. We reply by email.";

export const metadata: Metadata = {
  title: "Contact",
  description: DESCRIPTION,
  openGraph: {
    title: `Contact | ${site.name}`,
    description: DESCRIPTION,
  },
};

const enter = (step: number): { className: string; style: CSSProperties } => ({
  className: "animate-enter motion-reduce:animate-none",
  style: { animationDelay: `${step * 80}ms` },
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main id="top" className="mx-auto grid max-w-[1040px] gap-12 px-5 pt-16 pb-8 min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[900px]:pt-24">
        <div>
          <p className={`text-sm font-medium text-ink-muted ${enter(0).className}`} style={enter(0).style}>
            Contact
          </p>
          <h1
            className={`heading mt-3 text-ink ${enter(1).className}`}
            style={{ ...enter(1).style, fontSize: "clamp(36px, 5vw, 52px)", lineHeight: 1.05 }}
          >
            Get in touch
          </h1>
          <p className={`mt-4 text-lg text-ink-muted ${enter(2).className}`} style={enter(2).style}>
            {DESCRIPTION}
          </p>
          <div className="mt-8 space-y-4">
            {site.supportEmail ? (
              <ContactRow icon={<Mail className="size-5" />} label="Email" step={3}>
                <a href={`mailto:${site.supportEmail}`} className="transition-colors hover:text-accent">
                  {site.supportEmail}
                </a>
              </ContactRow>
            ) : null}
            {site.replyTime ? (
              <ContactRow icon={<Clock className="size-5" />} label="Usual reply time" step={4}>
                {site.replyTime}
              </ContactRow>
            ) : null}
          </div>
        </div>
        <div className="card rounded-28 p-6 sm:p-8">
          <ContactForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function ContactRow({ icon, label, step, children }: { icon: ReactNode; label: string; step: number; children: ReactNode }) {
  const motion = enter(step);
  return (
    <div className={`flex items-center gap-4 ${motion.className}`} style={motion.style}>
      <span aria-hidden="true" className="card flex size-12 shrink-0 items-center justify-center rounded-16 text-ink">
        {icon}
      </span>
      <div>
        <p className="text-sm text-ink-muted">{label}</p>
        <p className="font-medium text-ink">{children}</p>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { Hero } from "@/components/marketing/home/hero";
import { HowItWorks } from "@/components/marketing/home/how-it-works";
import { Pricing } from "@/components/marketing/home/pricing";
import { ProductTour } from "@/components/marketing/home/product-tour";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteNav } from "@/components/marketing/site-nav";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: { absolute: `${site.name}: ${site.tagline}` },
  description: site.description,
  openGraph: {
    title: `${site.name}: ${site.tagline}`,
    description: site.description,
  },
};

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />
        <ProductTour />
        <HowItWorks />
        <Pricing />
      </main>
      <SiteFooter />
    </>
  );
}

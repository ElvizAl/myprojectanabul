import { AboutSection } from "../components/about-section";
import { CallToActionSection } from "../components/call-to-action-section";
import { DemoSection } from "../components/demo-section";
import { FaqSection } from "../components/faq-section";
import { FeaturesSection } from "../components/features-section";
import { HeroSection } from "../components/hero-section";
import { HowItWorksSection } from "../components/how-it-works-section";

export function HomePage() {
  return (
    <main className="[&_em]:font-serif [&_em]:font-normal [&_em]:text-[#718567] [&_h2]:my-4 [&_h2]:font-heading [&_h2]:text-[34px] [&_h2]:leading-[1.2] [&_h2]:font-medium [&_h2]:tracking-[-1.3px] md:[&_h2]:text-[39px]">
      <HeroSection />
      <FeaturesSection />
      <AboutSection />
      <HowItWorksSection />
      <DemoSection />
      <FaqSection />
      <CallToActionSection />
    </main>
  );
}

import { useRef } from "react";
import { useHomeMotion } from "./use-home-motion";
import { useCurrentUser } from "@/modules/auth";
import { CallToActionSection } from "../components/call-to-action-section";
import { FaqSection } from "../components/faq-section";
import { FeaturesSection } from "../components/features-section";
import { HeroSection } from "../components/hero-section";
import { HowItWorksSection } from "../components/how-it-works-section";
import "./home.css";

export function HomePage() {
  const home = useRef<HTMLElement>(null);
  useHomeMotion(home);
  const signedIn = !!useCurrentUser().data;
  return (
    <main ref={home} className="home">
      <HeroSection signedIn={signedIn} />
      <FeaturesSection />
      <HowItWorksSection />
      <FaqSection />
      <CallToActionSection signedIn={signedIn} />
    </main>
  );
}

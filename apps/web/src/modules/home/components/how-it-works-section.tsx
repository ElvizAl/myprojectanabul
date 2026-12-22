import { AboutSection } from "./about-section";
import { DemoSection } from "./demo-section";
export function HowItWorksSection() {
  return (
    <section id="cara-kerja" className="home-guide">
      <div className="land-wrap">
        <div>
          <AboutSection />
          <ol>
            {[
              "Pilih profil kucing atau konsultasi umum.",
              "Tulis pertanyaan dengan bahasamu sendiri.",
              "Jawab pertanyaan lanjutan dan baca hasilnya.",
            ].map((step, i) => (
              <li key={step}>
                <span>{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
        <DemoSection />
      </div>
    </section>
  );
}

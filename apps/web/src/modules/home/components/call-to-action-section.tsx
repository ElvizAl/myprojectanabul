import { Link } from "@tanstack/react-router";
import { ArrowUpRight, PawPrint } from "lucide-react";
export function CallToActionSection({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="home-cta land-wrap">
      <PawPrint aria-hidden="true" />
      <h2>Apa yang ingin kamu tanyakan tentang kucingmu?</h2>
      <Link to={signedIn ? "/chat" : "/register"} className="land-btn">
        {signedIn ? "Buka chat" : "Buat akun"} <ArrowUpRight size={18} />
      </Link>
    </section>
  );
}

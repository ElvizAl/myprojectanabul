import { Cat, ArrowUp } from "lucide-react";
const year = new Date().getFullYear();

export function LandingFooter() {
  return (
    <footer className="land-foot land-wrap">
      <a className="land-logo" href="/#beranda">
        <span>
          <Cat size={20} />
        </span>
        AnabulCare
      </a>
      <small>© {year} AnabulCare</small>
      <a href="#beranda">
        Kembali ke atas <ArrowUp size={15} />
      </a>
    </footer>
  );
}

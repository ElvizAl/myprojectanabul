import { Link } from "@tanstack/react-router";
import { ArrowUpRight, CirclePlay, PawPrint } from "lucide-react";

export function HeroSection({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="home-hero">
      <div className="hero-photo">
        <img
          src="/images/home-tabby.webp"
          width="1536"
          height="1024"
          alt="Kucing oranye berbulu putih menatap ke atas"
          fetchPriority="high"
        />
        <svg
          className="hero-lines"
          aria-hidden="true"
          viewBox="0 0 80 75"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
        >
          <path d="M22 41 7 26M43 29 40 6M61 35 71 17" />
        </svg>
        <svg
          aria-hidden="true"
          className="hero-heart"
          viewBox="0 0 92 82"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            pathLength="1"
            d="M45 72C30 56 1 31 12 14 21 1 39 11 45 29 51 7 77 2 81 20 86 41 56 60 45 72Z"
          />
        </svg>
      </div>
      <div className="hero-copy">
        <div className="hero-label">
          <PawPrint size={15} fill="currentColor" />
          Asisten kesehatan kucing berbasis AI
        </div>
        <h1>
          Pahami kucingmu
          <br />
          <em>lebih dekat.</em>
        </h1>
        <p>
          Tanyakan soal perawatan, kenali gejala, dan cari tahu langkah selanjutnya lewat chat
          bersama AnabulCare.
        </p>
        <div className="hero-actions">
          <Link className="land-btn" to={signedIn ? "/chat" : "/login"}>
            Mulai konsultasi <ArrowUpRight size={19} />
          </Link>
          <a href="#demo">
            <CirclePlay size={20} />
            Lihat demo
          </a>
        </div>
      </div>
    </section>
  );
}

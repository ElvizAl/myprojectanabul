import { Link, Outlet } from "@tanstack/react-router";
import { ArrowLeft, Cat } from "lucide-react";
import type { ReactNode } from "react";
import "./auth.css";

export function AuthLayout({ children }: { children?: ReactNode } = {}) {
  return (
    <main className="auth-shell">
      <aside className="auth-intro">
        <Link to="/" className="auth-brand">
          <span>
            <Cat size={23} />
          </span>
          AnabulCare
        </Link>
        <div className="auth-slogan">
          Perhatian kecil,
          <br />
          <em>besar artinya.</em>
        </div>
        <div className="auth-photo" aria-hidden="true">
          <img
            src="/images/home-tabby.webp"
            alt=""
            width="1536"
            height="1024"
            fetchPriority="high"
          />
          <svg
            className="auth-rays"
            viewBox="0 0 70 54"
            fill="none"
            stroke="#df9945"
            strokeWidth="5"
            strokeLinecap="round"
          >
            <path d="M13 27 7 7M33 32 43 8M47 45 64 34" />
          </svg>
          <svg
            className="auth-heart"
            viewBox="0 0 92 82"
            fill="none"
            stroke="white"
            strokeWidth="5"
            strokeLinejoin="round"
          >
            <path d="M45 72C30 56 1 31 12 14 21 1 39 11 45 29 51 7 77 2 81 20 86 41 56 60 45 72Z" />
          </svg>
        </div>
      </aside>
      <section className="auth-main">
        <Link className="auth-back" to="/">
          <ArrowLeft size={16} />
          Beranda
        </Link>
        <div className="auth-content">{children ?? <Outlet />}</div>
      </section>
    </main>
  );
}

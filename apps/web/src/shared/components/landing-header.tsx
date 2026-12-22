import { Link } from "@tanstack/react-router";
import { ArrowRight, Cat, Menu } from "lucide-react";
import { useState } from "react";
import { UserDropdown } from "./user-dropdown";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@anvia/ui/components/sheet";
import "./landing.css";

const sections = [
  ["beranda", "Beranda"],
  ["tentang", "Fitur"],
  ["cara-kerja", "Cara kerja"],
  ["faq", "FAQ"],
] as const;

export function LandingHeader({
  user,
  onSignOut,
}: {
  user?: { name: string; email: string } | null;
  onSignOut?: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <header className="land-head land-wrap">
      <Link to="/" className="land-logo">
        <span>
          <Cat size={23} />
        </span>
        AnabulCare
      </Link>
      <nav aria-label="Navigasi utama">
        {sections.map(([id, title]) => (
          <a key={id} href={"/#" + id}>
            {title}
          </a>
        ))}{" "}
        {user && <Link to="/chat">Konsultasi</Link>}
      </nav>
      <div className="land-user">
        {user ? (
          <>
            <Link to="/cats" className="land-login">
              Kucingku
            </Link>
            <UserDropdown user={user} onSignOut={onSignOut} />
          </>
        ) : (
          <>
            <Link to="/login" className="land-login">
              Masuk
            </Link>
            <Link to="/register" className="land-btn">
              Daftar <ArrowRight size={16} />
            </Link>
          </>
        )}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="land-menu" aria-label="Buka menu">
            <Menu size={23} />
          </SheetTrigger>
          <SheetContent className="bg-white text-[#203e32]">
            <SheetHeader>
              <SheetTitle>AnabulCare</SheetTitle>
              <SheetDescription>Menu utama</SheetDescription>
            </SheetHeader>
            <nav aria-label="Navigasi mobile" className="grid gap-2 px-4">
              {[
                ...sections.map(([id, title]) => ["/#" + id, title]),
                ...(user
                  ? [
                      ["/cats", "Kucingku"],
                      ["/chat", "Konsultasi"],
                    ]
                  : [
                      ["/login", "Masuk"],
                      ["/register", "Daftar"],
                    ]),
              ].map(([href, label]) => (
                <SheetClose
                  key={href}
                  nativeButton={false}
                  render={<a href={href} className="rounded-xl p-3 hover:bg-[#edf5ee]" />}
                >
                  {label}
                </SheetClose>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

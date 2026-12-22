import { ArrowRight, PawPrint, Plus } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@anvia/ui/components/button";

export function CatEmptyState({ onCreate }: { onCreate?: () => void }) {
  return (
    <section className="cats-welcome">
      <div>
        <span className="cats-label">
          <PawPrint size={17} /> Kucingku
        </span>
        <h1>
          {onCreate ? "Kenalkan" : "Kenali kucingmu"}{" "}
          <em>{onCreate ? "si kecil." : "lebih dekat."}</em>
        </h1>
        <p>
          {onCreate
            ? "Mulai dengan nama kucingmu. Foto, berat badan, dan riwayat kesehatannya bisa kamu lengkapi nanti."
            : "Masuk untuk mengelola profil, mencatat berat badan, dan menyimpan catatan kesehatan kucingmu."}
        </p>
        {onCreate ? (
          <Button onClick={onCreate} className="cats-action">
            <Plus />
            Buat profil kucing
          </Button>
        ) : (
          <Link to="/login" className="cats-action">
            Masuk <ArrowRight size={17} />
          </Link>
        )}
      </div>
      <img src="/images/home-tabby.webp" alt="" />
    </section>
  );
}

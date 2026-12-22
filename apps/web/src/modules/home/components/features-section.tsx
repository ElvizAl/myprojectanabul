import { HeartPulse, BookOpenText, Cat } from "lucide-react";
const features = [
  {
    icon: Cat,
    title: "Profil kucing",
    text: "Simpan usia, berat badan, dan riwayat kesehatan untuk setiap kucingmu.",
  },
  {
    icon: HeartPulse,
    title: "Skrining awal",
    text: "Ceritakan perubahan yang kamu lihat untuk mengetahui tingkat urgensinya.",
  },
  {
    icon: BookOpenText,
    title: "Referensi kesehatan",
    text: "Buka sumber yang disertakan dalam jawaban untuk mempelajari suatu kondisi.",
  },
];
export function FeaturesSection() {
  return (
    <section className="home-features land-wrap" id="tentang" aria-label="Fitur AnabulCare">
      {features.map(({ icon: Icon, title, text }) => (
        <div key={title}>
          <span>
            <Icon size={24} strokeWidth={1.75} />
          </span>
          <div>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

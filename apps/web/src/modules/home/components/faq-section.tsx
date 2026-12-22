import { Plus } from "lucide-react";
const items = [
  [
    "Apa itu AnabulCare?",
    "AnabulCare adalah asisten AI untuk pemilik kucing. Kamu bisa bertanya tentang perawatan sehari-hari atau melakukan skrining awal berdasarkan gejala yang kamu amati.",
  ],
  [
    "Apakah aku harus membuat profil kucing?",
    "Untuk pertanyaan umum, cukup masuk dan pilih Konsultasi umum. Untuk skrining, tambahkan profil di Kucingku lalu pilih namanya saat memulai chat.",
  ],
  [
    "Bisakah aku menambahkan lebih dari satu kucing?",
    "Bisa. Buat profil untuk setiap kucing di halaman Kucingku. Saat membuka chat baru, pilih kucing yang ingin kamu bahas.",
  ],
  [
    "Apakah hasil skrining bisa menjadi diagnosis?",
    "Tidak. AI bisa keliru. Hasil skrining hanya memberikan gambaran awal. Dokter hewan perlu memeriksa kucingmu untuk menentukan diagnosis dan penanganan.",
  ],
];
export function FaqSection() {
  return (
    <section id="faq" className="home-faq land-wrap">
      <div>
        <span className="home-label">FAQ</span>
        <h2>Pertanyaan yang sering muncul</h2>
      </div>
      <div>
        {items.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus size={19} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

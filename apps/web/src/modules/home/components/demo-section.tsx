import { useState } from "react";
import { Cat, MessageCircle } from "lucide-react";
const examples = [
  [
    "Nafsu makan",
    "Milo biasanya lahap, tapi hari ini makannya sedikit.",
    "Sejak kapan porsi makan Milo berkurang? Apakah ia masih mau minum dan bermain seperti biasanya?",
  ],
  [
    "Perilaku",
    "Akhir-akhir ini Moka sering sembunyi di bawah sofa.",
    "Kapan Moka mulai lebih sering bersembunyi? Ada perubahan di rumah atau kebiasaan hariannya?",
  ],
  [
    "Perawatan",
    "Aku baru adopsi anak kucing. Mulai dari mana, ya?",
    "Berapa kira-kira usia anak kucingmu? Kamu ingin mulai dari makanan, kebersihan, atau rutinitas hariannya?",
  ],
] as const;
export function DemoSection() {
  const [index, setIndex] = useState(0);
  const [, question, answer] = examples[index];
  return (
    <div id="demo" className="home-demo">
      <div className="demo-card">
        <div>
          <span className="land-logo">
            <span>
              <Cat size={18} />
            </span>
            AnabulCare
          </span>
          <small>Contoh chat</small>
        </div>
        <div aria-live="polite" className="demo-messages">
          <p key={question}>{question}</p>
          <p key={answer}>{answer}</p>
        </div>
        <div className="demo-options">
          <strong>
            <MessageCircle size={15} /> Pilih topik demo
          </strong>
          {examples.map(([label], i) => (
            <button
              key={label}
              type="button"
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

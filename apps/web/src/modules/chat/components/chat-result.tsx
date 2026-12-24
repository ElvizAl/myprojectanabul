import type { PublicResultData } from "../api/consultation-response";
import { CircleAlert, BookOpen, ArrowUpRight, Globe } from "lucide-react";

const urgencyLabels = {
  LOW: "Rendah",
  MODERATE: "Sedang",
  HIGH: "Tinggi",
  EMERGENCY: "Darurat",
  UNKNOWN: "Belum diketahui",
} satisfies Record<PublicResultData["urgency"], string>;

export function ChatResult({
  result,
  showMessage = false,
}: {
  result: PublicResultData;
  showMessage?: boolean;
}) {
  const screening = result.type !== "TEXT";
  const urgent = result.urgency === "HIGH" || result.urgency === "EMERGENCY";
  return (
    <div className="mt-3 space-y-3 text-sm leading-6 text-[#46523f]">
      {screening && (
        <div
          role={urgent ? "alert" : undefined}
          className={`rounded-xl border p-3 ${urgent ? "border-red-200 bg-red-50 text-red-900" : "border-[#dce3d2] bg-[#f1f5eb]"}`}
        >
          <p className="flex items-center gap-2 font-semibold">
            <CircleAlert size={16} /> Tingkat urgensi: {urgencyLabels[result.urgency]}
          </p>
          <p className="mt-1 text-xs">Hasil skrining awal, bukan diagnosis dokter hewan.</p>
        </div>
      )}
      {showMessage && <p className="whitespace-pre-wrap break-words">{result.message}</p>}
      {result.possibleConditions.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-semibold">Kemungkinan kondisi</h3>
          {result.possibleConditions.map((condition, index) => (
            <div
              key={`${condition.diseaseId}-${index}`}
              className="rounded-xl border border-[#e3e7de] p-3"
            >
              <p className="font-medium">{condition.name}</p>
              <p>{condition.explanation}</p>
              {condition.supportingSigns.length > 0 && (
                <p className="mt-1 text-xs">
                  Tanda pendukung: {condition.supportingSigns.join(", ")}
                </p>
              )}
              {condition.missingInformation.length > 0 && (
                <p className="mt-1 text-xs">
                  Informasi yang masih diperlukan: {condition.missingInformation.join(", ")}
                </p>
              )}
            </div>
          ))}
        </section>
      )}
      {result.recommendations.length > 0 && (
        <section>
          <h3 className="font-semibold">Rekomendasi</h3>
          <ul className="ml-5 list-disc">
            {result.recommendations.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      {result.warnings.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
          <h3 className="font-semibold">Perhatian</h3>
          <ul className="ml-5 list-disc">
            {result.warnings.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      {result.persisted === false && (
        <p className="text-xs text-[#89917f]">Hasil ini belum tersimpan pada riwayat skrining.</p>
      )}
      {result.references.some((reference) => reference.sources.length > 0) && (
        <details className="ac-sources">
          <summary>
            <BookOpen size={15} /> Sumber ·{" "}
            {result.references.reduce((n, r) => n + r.sources.length, 0)}
          </summary>
          <ul className="mt-1 space-y-1 text-xs">
            {result.references.flatMap((reference) =>
              reference.sources.map((source) => (
                <li key={reference.diseaseId + source.url + source.name}>
                  <a href={source.url} target="_blank" rel="noreferrer" className="ac-source">
                    <Globe size={15} />
                    {source.name}
                    <ArrowUpRight size={14} />
                  </a>
                </li>
              )),
            )}
          </ul>
        </details>
      )}
    </div>
  );
}

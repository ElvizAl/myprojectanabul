import { diseaseSchema, type Disease } from "../rag/disease.schema";

export type EducationalAspect =
  | "common_symptoms"
  | "symptoms"
  | "treatment"
  | "prevention"
  | "general";

// Normalize only intent words. Keep the original message for history and screening.
export const normalizeEducationalInput = (input: string) =>
  input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(
      /\b(?:treatment|treatmet|treatmen|tretmen|tretment)(?:[- ]?(nya))?\b/g,
      "penanganan$1",
    );

const SYMPTOMS_ASPECT_PATTERN = /\b(?:gejala|tanda|ciri)(?:nya)?\b/;
const TREATMENT_ASPECT_PATTERN =
  /\b(?:penanganan|pengobatan|terapi|diobati|mengobati|perawatan)(?:nya)?\b/;
const PREVENTION_ASPECT_PATTERN =
  /\b(?:cegah|dicegah|pencegahan|mencegah|pengurangan\s+risiko|mengurangi\s+risiko)(?:nya)?\b/;
const COMMON_SYMPTOMS_PATTERN = /\b(?:gejala|tanda|ciri)(?:-\w+)?\s+umum\b/;
const ADDITIONAL_ASPECT_PATTERN =
  /\b(?:darurat|diagnosis|diagnosa|diagnostik|penyebab|komplikasi|durasi|berapa\s+lama|tanda\s+khas|gejala\s+khas)(?:nya)?\b/;

// Remove only a standalone duration aside from general-signs questions. Keep
// temporal qualifiers that are part of the clinical finding (e.g. gradual onset,
// duration thresholds for severe symptoms, or conditions such as after eating).
export const projectReportedSigns = (text: string): string =>
  text.replace(
    /,\s*dengan\s+gejala\s+yang\s+(?:(?:umumnya|biasanya)\s+)?berlangsung\s+(?:sekitar\s+)?\d+(?:\s*[-–]\s*\d+|\s+sampai\s+\d+)?\s+(?:jam|hari|minggu|bulan)(?=\s*[.!?]|\s*$)/giu,
    "",
  );

export const detectEducationalAspect = (input: string): EducationalAspect => {
  const normalized = normalizeEducationalInput(input);

  const asksSymptoms = SYMPTOMS_ASPECT_PATTERN.test(normalized);
  const asksTreatment = TREATMENT_ASPECT_PATTERN.test(normalized);
  const asksPrevention = PREVENTION_ASPECT_PATTERN.test(normalized);
  const matchCount = [asksSymptoms, asksTreatment, asksPrevention].filter(Boolean).length;

  if (matchCount !== 1) {
    return "general";
  }

  // Keep complete evidence when the user also requests another clinical aspect.
  if (ADDITIONAL_ASPECT_PATTERN.test(normalized)) return "general";
  if (asksSymptoms)
    return COMMON_SYMPTOMS_PATTERN.test(normalized) ? "common_symptoms" : "symptoms";
  if (asksTreatment) return "treatment";
  return "prevention";
};

const selectDiseaseSectionsForAspect = (
  disease: Disease,
  aspect: EducationalAspect,
): Array<[string, string | null]> => {
  switch (aspect) {
    case "common_symptoms":
      return [["Gejala yang dilaporkan", projectReportedSigns(disease.commonSigns)]];
    case "symptoms":
      return [
        ["Gejala yang dilaporkan", disease.commonSigns],
        ["Tanda khas", disease.characteristicSigns],
      ];
    case "treatment":
      return [
        ["Penanganan", disease.treatment],
        ["Peringatan", disease.warnings],
      ];
    case "prevention":
      return [
        ["Pencegahan", disease.prevention],
        ["Peringatan", disease.warnings],
      ];
    case "general":
      return [
        ["Deskripsi", disease.description],
        ["Gejala umum", disease.commonSigns],
        ["Tanda khas", disease.characteristicSigns],
        ["Tanda darurat", disease.emergencySigns],
        ["Penanganan", disease.treatment],
        ["Pencegahan", disease.prevention],
        ["Peringatan", disease.warnings],
      ];
  }
};

/** Scope only single-aspect educational answers, never active screenings or general questions. */
export function educationalResponseInstructions(aspect: EducationalAspect): string {
  if (aspect === "general") return "";
  const scope = {
    common_symptoms:
      "Answer general symptoms only from the reported-signs passage. Describe symptoms as possible findings unless the passage itself explicitly specifies their frequency. Use one concise paragraph or a list of signs only. Do not introduce the pathogen, definition, etiology, transmission, exposure, symptom duration, diagnostic tests, characteristic signs, unrelated complications, or signs in humans. Do not state what causes the disease even if its name or alias identifies a pathogen. Preserve any explicit distinction between mild and severe cases, including timing that is part of a clinical sign or urgent threshold.",
    symptoms:
      "Answer only the symptoms asked about, from the reported-signs and characteristic-signs passages. Do not introduce diagnostic tests, causes, treatment, prevention, or signs in humans.",
    treatment:
      "Answer only veterinary management from the treatment passage. Preserve the exact scope of prescription language: do not claim that every environmental, dietary, or monitoring intervention requires a prescription. If the source places the approach under veterinary management, retain that wording rather than expanding the scope. Put relevant safety warnings only in warnings; copy each relevant complete warning sentence or independent clause verbatim from the retrieved source, including its examples, conditions, negation, and exceptions, such as 'tanpa arahan dokter hewan'. Never generalize a risk from named medicines to a wider class or add a frequency or fatality claim. Never supply medication dosages.",
    prevention:
      "Answer only prevention or risk reduction from the prevention passage. Use warnings only if directly related to prevention. Do not describe the treatment of an already sick cat, or relabel risk reduction as proven prevention.",
  }[aspect];
  return `\n# CURRENT EDUCATIONAL RESPONSE SCOPE\n${scope}\nPrefer short, near-verbatim excerpts of relevant retrieved sentences and clauses over free paraphrasing. A section title or the user's phrase 'gejala umum' is not evidence of frequency. Retain every qualifier (dapat, bila, hanya, pada kasus berat, tanpa arahan dokter hewan) with the claim it qualifies. Do not insert 'selalu', 'pasti', 'sering', 'banyak', 'fatal', or severity/frequency terms unless explicitly present with that same claim. Do not add background or a concluding clinical explanation. Never omit an applicable safety warning or delay emergency escalation; medical safety and output schema rules still take priority.\n`;
}

export const projectEducationalSearchOutput = (
  rawResult: string,
  aspect: EducationalAspect,
): string | undefined => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawResult);
  } catch {
    return undefined;
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    return undefined;
  }

  const formattedEntries: string[] = [];

  for (const item of parsed) {
    if (typeof item !== "object" || item === null || !("document" in item)) {
      continue;
    }

    const validDisease = diseaseSchema.safeParse((item as { document: unknown }).document);
    if (!validDisease.success) {
      continue;
    }

    const disease = validDisease.data;
    const alt = disease.alternateName.trim().length > 0 ? ` (${disease.alternateName.trim()})` : "";
    const diseaseTitle = `${disease.name}${alt}`;
    const felineLabel = /kucing|feline/i.test(diseaseTitle)
      ? diseaseTitle
      : `${diseaseTitle} pada kucing`;

    const sectionLines = selectDiseaseSectionsForAspect(disease, aspect)
      .filter(
        (entry): entry is [string, string] =>
          typeof entry[1] === "string" && entry[1].trim().length > 0,
      )
      .map(([label, text]) => `${felineLabel} — ${label}: ${text.trim()}`);

    formattedEntries.push(
      [`ID Penyakit: ${disease.id}`, `Penyakit pada kucing: ${diseaseTitle}`, ...sectionLines].join(
        "\n",
      ),
    );
  }

  if (formattedEntries.length === 0) {
    return undefined;
  }

  return formattedEntries.join("\n\n---\n\n");
};

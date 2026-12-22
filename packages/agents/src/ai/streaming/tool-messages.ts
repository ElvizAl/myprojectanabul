const toolMessages: Record<string, { start: string; end: string; error: string }> = {
  get_cat_profile: {
    start: "Memeriksa profil kucing...",
    end: "Pemeriksaan profil selesai.",
    error: "Pemeriksaan profil tidak dapat diselesaikan.",
  },
  search_diseases: {
    start: "Mencari referensi kesehatan...",
    end: "Pencarian referensi selesai.",
    error: "Pencarian referensi mengalami kendala.",
  },
  get_disease_details: {
    start: "Memeriksa detail penyakit...",
    end: "Pemeriksaan detail selesai.",
    error: "Pemeriksaan detail penyakit mengalami kendala.",
  },
  update_screening_context: {
    start: "Memperbarui informasi gejala...",
    end: "Pemrosesan informasi selesai.",
    error: "Pembaruan informasi gejala tidak diterapkan.",
  },
  assess_screening_context: {
    start: "Menilai informasi yang tersedia...",
    end: "Penilaian konteks selesai.",
    error: "Penilaian konteks mengalami kendala.",
  },
  ask_questions: {
    start: "Menyiapkan pertanyaan tambahan...",
    end: "Pertanyaan selesai diproses.",
    error: "Penyiapan pertanyaan mengalami kendala.",
  },
};

export const getToolMessage = (
  toolName: string,
  phase: "start" | "end" | "error",
): string | undefined =>
  Object.hasOwn(toolMessages, toolName) ? toolMessages[toolName]?.[phase] : undefined;

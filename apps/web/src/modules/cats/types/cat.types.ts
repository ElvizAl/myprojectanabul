export type CatProfile = {
  id: string;
  name: string;
  gender: "LAKI_LAKI" | "PEREMPUAN";
  birthDate: Date | null;
  breed: string | null;
  vaccineStatus: "TIDAK_VAKSIN" | "VAKSIN";
  healthHistory: string | null;
};

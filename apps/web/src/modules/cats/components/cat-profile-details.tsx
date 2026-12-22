import {
  CalendarDays,
  VenusAndMars,
  Pencil,
  Scale,
  Syringe,
  ShieldCheck,
  Heart,
  Loader2,
  Trash2,
} from "lucide-react";
import { Button } from "@anvia/ui/components/button";
import type { CatProfile } from "@anvia/shared";

const genderLabels = { MALE: "Jantan", FEMALE: "Betina", UNKNOWN: "Belum diketahui" };
const vaccinationLabels = {
  COMPLETE: "Lengkap",
  INCOMPLETE: "Belum lengkap",
  UNVACCINATED: "Belum vaksin",
  UNKNOWN: "Belum diketahui",
};

type Props = {
  profil: CatProfile;
  confirmDelete: boolean;
  deleting: boolean;
  setConfirmDelete: (open: boolean) => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
};

export function CatProfileDetails({
  profil,
  confirmDelete,
  deleting,
  setConfirmDelete,
  onEdit,
  onDelete,
}: Props) {
  const birthday = profil.birthDate
    ? new Intl.DateTimeFormat("id-ID", {
        dateStyle: "long",
        timeZone: "UTC",
      }).format(new Date(profil.birthDate))
    : "Belum diisi";

  const fields = [
    { icon: VenusAndMars, label: "Jenis kelamin", value: genderLabels[profil.gender] },
    { icon: CalendarDays, label: "Tanggal lahir", value: birthday },
    {
      icon: Scale,
      label: "Berat badan",
      value: profil.weight === null ? "Belum diisi" : profil.weight.toLocaleString("id-ID") + " kg",
    },
    { icon: Syringe, label: "Vaksinasi", value: vaccinationLabels[profil.vaccinationStatus] },
    {
      icon: ShieldCheck,
      label: "Status steril",
      value: profil.isNeutered === null ? "Belum diketahui" : profil.isNeutered ? "Sudah" : "Belum",
    },
  ];
  return (
    <section className="cats-details">
      <header>
        <h2>Detail profil</h2>
        <Button
          variant="outline"
          disabled={deleting || confirmDelete}
          className="rounded-full px-4"
          onClick={onEdit}
        >
          <Pencil size={15} />
          Edit profil
        </Button>
      </header>
      <dl>
        {fields.map(({ icon: Icon, label, value }) => (
          <div key={label}>
            <dt>
              <Icon size={18} aria-hidden="true" />
              {label}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="cats-notes">
        <h3>
          <Heart size={17} aria-hidden="true" /> Catatan kesehatan
        </h3>
        <p>
          {profil.medicalHistory || "Belum ada catatan. Pilih Edit profil untuk menambahkannya."}
        </p>
      </div>
      <div className="mt-5">
        {confirmDelete ? (
          <div
            role="group"
            aria-label="Konfirmasi hapus profil"
            className="rounded-xl bg-red-50 p-4"
          >
            <p className="text-sm font-medium text-red-900">Hapus profil {profil.name}?</p>
            <p className="mt-2 text-xs leading-5 text-red-800">
              Data profil akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button variant="outline" disabled={deleting} onClick={() => setConfirmDelete(false)}>
                Batal
              </Button>
              <Button
                disabled={deleting}
                onClick={onDelete}
                className="bg-red-700 text-white hover:bg-red-800"
              >
                {deleting ? <Loader2 className="animate-spin" /> : <Trash2 size={14} />}
                {deleting ? "Menghapus..." : "Ya, hapus profil"}
              </Button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            className="flex items-center gap-2 text-sm text-red-700 hover:underline"
          >
            <Trash2 size={14} /> Hapus profil
          </button>
        )}
      </div>
    </section>
  );
}

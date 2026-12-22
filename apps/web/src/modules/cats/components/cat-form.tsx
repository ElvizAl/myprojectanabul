import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@anvia/ui/components/button";
import { Input } from "@anvia/ui/components/input";
import { Label } from "@anvia/ui/components/label";
import { catProfileToday } from "@anvia/shared";
import { catSchema } from "../schemas/cat.schema";
import type { CatInput } from "../schemas/cat.schema";

type Props = {
  initialValues?: CatInput;
  onSave: (data: CatInput) => Promise<void> | void;
  onCancel: () => void;
  onSavingChange: (saving: boolean) => void;
};

export function CatForm({ initialValues, onSave, onCancel, onSavingChange }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CatInput>({
    resolver: zodResolver(catSchema),
    defaultValues: initialValues ?? {
      name: "",
      gender: "UNKNOWN",
      birthDate: "",
      breed: "",
      weight: null,
      isNeutered: "",
      vaccinationStatus: "UNKNOWN",
      medicalHistory: "",
    },
  });

  async function save(data: CatInput) {
    onSavingChange(true);
    try {
      await onSave(data);
    } catch {
      toast.error("Gagal menyimpan kucing. Silakan coba lagi.");
    } finally {
      onSavingChange(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(save)} noValidate className="space-y-5">
      <fieldset disabled={isSubmitting} className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cat-name">Nama kucing</Label>
          <Input
            id="cat-name"
            required
            maxLength={100}
            className="h-12 rounded-xl border-[#d4e2da] bg-white"
            {...register("name")}
            aria-invalid={!!errors.name}
            aria-describedby="cat-name-error"
          />
          <p id="cat-name-error" role="status" className="text-sm text-destructive">
            {errors.name?.message}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cat-gender">Jenis kelamin</Label>
          <select
            id="cat-gender"
            {...register("gender")}
            aria-invalid={!!errors.gender}
            className="h-12 w-full rounded-xl border border-[#d4e2da] bg-white px-3 text-sm"
            aria-describedby="cat-gender-error"
          >
            <option value="UNKNOWN">Belum diketahui</option>
            <option value="MALE">Jantan</option>
            <option value="FEMALE">Betina</option>
          </select>
          <p id="cat-gender-error" className="text-sm text-destructive">
            {errors.gender?.message}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cat-birth">Tanggal lahir</Label>
          <Input
            id="cat-birth"
            type="date"
            max={catProfileToday()}
            className="h-12 rounded-xl border-[#d4e2da] bg-white"
            {...register("birthDate")}
            aria-invalid={!!errors.birthDate}
            aria-describedby="cat-birth-error"
          />
          <p id="cat-birth-error" className="text-sm text-destructive">
            {errors.birthDate?.message}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cat-breed">Ras</Label>
          <Input
            id="cat-breed"
            maxLength={100}
            aria-invalid={!!errors.breed}
            className="h-12 rounded-xl border-[#d4e2da] bg-white"
            {...register("breed")}
            aria-describedby="cat-breed-error"
          />
          <p id="cat-breed-error" className="text-sm text-destructive">
            {errors.breed?.message}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cat-weight">Berat badan (kg)</Label>
          <Input
            id="cat-weight"
            type="number"
            min="0"
            step="any"
            {...register("weight", {
              setValueAs: (value) => (value == null || value === "" ? null : Number(value)),
            })}
            aria-invalid={!!errors.weight}
            aria-describedby="cat-weight-error"
            className="h-12 rounded-xl border-[#d4e2da] bg-white"
          />
          <p id="cat-weight-error" className="text-sm text-destructive">
            {errors.weight?.message}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cat-neutered">Status steril</Label>
          <select
            id="cat-neutered"
            {...register("isNeutered")}
            className="h-12 w-full rounded-xl border border-[#d4e2da] bg-white px-3 text-sm"
          >
            <option value="">Belum diketahui</option>
            <option value="yes">Sudah</option>
            <option value="no">Belum</option>
          </select>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="cat-vaccine">Status vaksin</Label>
          <select
            id="cat-vaccine"
            {...register("vaccinationStatus")}
            aria-invalid={!!errors.vaccinationStatus}
            className="h-12 w-full rounded-xl border border-[#d4e2da] bg-white px-3 text-sm"
            aria-describedby="cat-vaccine-error"
          >
            <option value="UNKNOWN">Belum diketahui</option>
            <option value="UNVACCINATED">Belum vaksin</option>
            <option value="INCOMPLETE">Belum lengkap</option>
            <option value="COMPLETE">Lengkap</option>
          </select>
          <p id="cat-vaccine-error" className="text-sm text-destructive">
            {errors.vaccinationStatus?.message}
          </p>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="cat-history">Riwayat kesehatan</Label>
          <textarea
            id="cat-history"
            {...register("medicalHistory")}
            rows={3}
            maxLength={5000}
            aria-invalid={!!errors.medicalHistory}
            className="w-full rounded-xl border border-[#d4e2da] bg-white p-3 text-sm"
            aria-describedby="cat-history-error"
          />
          <p id="cat-history-error" className="text-sm text-destructive">
            {errors.medicalHistory?.message}
          </p>
        </div>
      </fieldset>
      <div className="flex justify-end gap-2 border-t border-[#edf0e7] pt-5">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-11 rounded-xl bg-[#205440] px-5 text-white"
        >
          {isSubmitting ? "Menyimpan..." : "Simpan profil"}
        </Button>
        <Button
          type="button"
          className="h-11 rounded-full px-5"
          variant="outline"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          Batal
        </Button>
      </div>
    </form>
  );
}

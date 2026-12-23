import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@anvia/ui/components/button";
import { CatForm } from "./cat-form";
import type { CatInput } from "../schemas/cat.schema";
import type { CatProfile } from "@anvia/shared";

type Props = {
  cat?: CatProfile;
  onClose: () => void;
  onSave: (data: CatInput) => Promise<void> | void;
};

export function CatFormDialog({ cat, onClose, onSave }: Props) {
  const [saving, setSaving] = useState(false);

  return (
    <Dialog.Root
      open
      disablePointerDismissal
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="cats-shade fixed inset-0 z-50 bg-[#103326]/35 backdrop-blur-sm" />
        <Dialog.Popup className="cats-popup fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-[#e1e5d9] bg-[#ffffff] p-6 text-[#193e30] shadow-xl outline-none sm:p-8">
          <div className="mb-6 pr-10">
            <Dialog.Title className="font-heading text-2xl font-semibold">
              {cat ? "Perbarui profil" : "Kenalkan kucingmu"}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm text-[#53695e]">
              Cukup isi nama kucing. Informasi lain bisa dilengkapi nanti.
            </Dialog.Description>
          </div>
          <Dialog.Close
            disabled={saving}
            render={
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-5 right-5"
                aria-label="Tutup dialog"
              />
            }
          >
            <X />
          </Dialog.Close>
          <CatForm
            initialValues={
              cat
                ? {
                    name: cat.name,
                    gender: cat.gender,
                    birthDate: cat.birthDate?.slice(0, 10) ?? "",
                    breed: cat.breed ?? "",
                    weight: cat.weight,
                    isNeutered: cat.isNeutered === null ? "" : cat.isNeutered ? "yes" : "no",
                    vaccinationStatus: cat.vaccinationStatus,
                    medicalHistory: cat.medicalHistory ?? "",
                  }
                : undefined
            }
            onSave={onSave}
            onCancel={onClose}
            onSavingChange={setSaving}
          />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

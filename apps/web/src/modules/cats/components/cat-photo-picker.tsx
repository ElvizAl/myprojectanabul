import { Dialog } from "@base-ui/react/dialog";
import { Camera, Cat, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@anvia/ui/components/button";
import { catPhotos } from "../cat-photos";

export function CatPhotoPicker({
  catName,
  photoId,
  disabled,
  onSave,
}: {
  catName: string;
  photoId: string | null;
  disabled: boolean;
  onSave: (photoId: string | null) => void;
}) {
  const [draft, setDraft] = useState(photoId);

  return (
    <Dialog.Root
      onOpenChange={(open) => {
        if (open) setDraft(photoId);
      }}
    >
      <Dialog.Trigger
        disabled={disabled}
        render={
          <Button variant="outline" size="sm" className="mt-4 h-10 rounded-full bg-white px-4" />
        }
      >
        <Camera size={16} />
        {photoId ? "Ganti foto" : "Pilih foto"}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="cats-shade fixed inset-0 z-50 bg-[#103326]/35 backdrop-blur-sm" />
        <Dialog.Popup className="cats-popup fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-[#e1e5d9] bg-[#ffffff] p-5 text-[#193e30] shadow-xl outline-none sm:p-6">
          <Dialog.Title className="font-heading text-xl font-semibold break-words">
            Pilih foto untuk {catName}
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-[#53695e]">
            Pilihan disimpan di browser ini.
          </Dialog.Description>
          <fieldset className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
            <legend className="sr-only">Foto profil kucing</legend>
            {[{ id: null, name: "Ikon bawaan", photoUrl: null }, ...catPhotos].map((photo) => (
              <label key={photo.id ?? "default"} className="relative block min-w-0 cursor-pointer">
                <input
                  type="radio"
                  name="cat-photo"
                  checked={draft === photo.id}
                  onChange={() => setDraft(photo.id)}
                  className="peer sr-only"
                />
                <span className="grid aspect-square w-full place-items-center overflow-hidden rounded-xl border-2 border-transparent bg-[#edf0e5] text-[#718567] peer-checked:border-[#587649] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#587649] hover:border-[#98ad86]">
                  {photo.photoUrl ? (
                    <img src={photo.photoUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <Cat aria-hidden="true" size={28} />
                  )}
                </span>
                <span className="sr-only">{photo.name}</span>
                {draft === photo.id && (
                  <span className="absolute right-1 bottom-1 grid size-5 place-items-center rounded-full bg-[#365531] text-white">
                    <Check size={13} aria-hidden="true" />
                  </span>
                )}
              </label>
            ))}
          </fieldset>
          <div className="mt-5 flex justify-end gap-2">
            <Dialog.Close render={<Button variant="outline" className="rounded-full" />}>
              Batal
            </Dialog.Close>
            <Dialog.Close
              render={
                <Button className="rounded-full bg-[#205440] text-white hover:bg-[#193e30]" />
              }
              onClick={() => onSave(draft)}
            >
              Simpan foto
            </Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

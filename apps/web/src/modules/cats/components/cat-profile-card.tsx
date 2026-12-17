import { Cat, Heart, PawPrint } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { CatProfile } from "@anvia/shared";
import { getCatPhotoUrl, readCatPhoto, saveCatPhoto } from "../cat-photos";
import { CatPhotoPicker } from "./cat-photo-picker";

export function CatProfileCard({
  cat,
  photoDisabled,
}: {
  cat?: CatProfile;
  photoDisabled: boolean;
}) {
  const [photoId, setPhotoId] = useState(() => (cat ? readCatPhoto(cat.userId, cat.id) : null));
  const photoUrl = getCatPhotoUrl(photoId);

  function updatePhoto(id: string | null) {
    if (!cat) return;
    setPhotoId(id);
    if (!saveCatPhoto(cat.userId, cat.id, id)) {
      toast.error("Browser tidak bisa menyimpan pilihan foto.");
    }
  }

  return (
    <aside className="mx-auto w-full max-w-60 overflow-hidden rounded-[28px] border border-[#e1e5d9] bg-[#fffefb] text-center shadow-[0_6px_24px_#71856708]">
      <div className="relative flex h-28 items-center justify-center bg-[#edf0e5]">
        <PawPrint
          aria-hidden="true"
          className="absolute top-4 left-5 size-4 -rotate-12 text-[#c4cdb7]"
        />
        <Heart
          aria-hidden="true"
          className="absolute right-5 bottom-5 size-4 rotate-12 fill-[#ead7c2] text-[#c5a582]"
        />
        <div className="flex size-16 items-center justify-center overflow-hidden rounded-[22px] bg-[#fffefb] text-[#718567] shadow-sm">
          {photoUrl ? (
            <img src={photoUrl} alt="" className="size-full object-cover" />
          ) : (
            <Cat size={37} strokeWidth={1.4} aria-hidden="true" />
          )}
        </div>
      </div>
      <div className="px-4 pt-4 pb-5">
        <p className="mb-1.5 text-[9px] font-medium tracking-[0.15em] text-[#718567]">
          TEMAN KECILMU
        </p>
        <h2 className="font-heading text-xl leading-tight font-semibold break-words">
          {cat?.name || "Si kecil"}
        </h2>
        <p className="mt-1.5 text-xs break-words text-[#737a70]">
          {cat?.breed || "Ras belum diisi"}
        </p>
        {cat && (
          <CatPhotoPicker
            catName={cat.name}
            photoId={photoId}
            disabled={photoDisabled}
            onSave={updatePhoto}
          />
        )}
      </div>
    </aside>
  );
}

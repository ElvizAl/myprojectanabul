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
  cat: CatProfile;
  photoDisabled: boolean;
}) {
  const [photoId, setPhotoId] = useState(() => readCatPhoto(cat.userId, cat.id));
  const photoUrl = getCatPhotoUrl(photoId);

  function updatePhoto(id: string | null) {
    setPhotoId(id);
    if (!saveCatPhoto(cat.userId, cat.id, id)) {
      toast.error("Browser tidak bisa menyimpan pilihan foto.");
    }
  }

  return (
    <aside className="cats-identity">
      <PawPrint
        aria-hidden="true"
        className="absolute top-8 left-[12%] -rotate-12 text-[#9fc8ac]"
        size={32}
      />
      <Heart
        aria-hidden="true"
        className="absolute right-[12%] top-16 rotate-12 fill-[#ffdaab] text-[#da934a]"
        size={24}
      />
      <div className="cats-portrait">
        {photoUrl ? (
          <img src={photoUrl} alt="" className="size-full object-cover" />
        ) : (
          <Cat size={68} strokeWidth={1.35} aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0">
        <h2>{cat.name}</h2>
        <p>{cat.breed || "Ras belum diisi"}</p>
        <CatPhotoPicker
          catName={cat.name}
          photoId={photoId}
          disabled={photoDisabled}
          onSave={updatePhoto}
        />
      </div>
    </aside>
  );
}

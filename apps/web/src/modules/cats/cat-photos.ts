const photoFiles = [
  "WhatsApp Image 2026-12-17 at 20.38.16.jpeg",
  "WhatsApp Image 2026-12-17 at 20.38.29.jpeg",
  "WhatsApp Image 2026-12-17 at 20.38.31.jpeg",
  "WhatsApp Image 2026-12-17 at 20.38.33.jpeg",
  "WhatsApp Image 2026-12-17 at 20.39.06.jpeg",
  "WhatsApp Image 2026-12-17 at 20.39.07.jpeg",
  "WhatsApp Image 2026-12-17 at 20.39.08 (1).jpeg",
  "WhatsApp Image 2026-12-17 at 20.39.08.jpeg",
  "WhatsApp Image 2026-12-17 at 20.39.10.jpeg",
];

export const catPhotos = photoFiles.map((file, index) => ({
  id: file,
  name: `Foto kucing ${index + 1}`,
  photoUrl: `${import.meta.env.BASE_URL}kucing/${encodeURIComponent(file)}`,
}));

export function getCatPhotoUrl(photoId: string | null) {
  return catPhotos.find((photo) => photo.id === photoId)?.photoUrl;
}

function storageKey(userId: string, catId: string) {
  return `anabulcare.cat-photo.${userId}.${catId}`;
}

export function readCatPhoto(userId: string, catId: string) {
  try {
    const photoId = localStorage.getItem(storageKey(userId, catId));
    return photoFiles.includes(photoId ?? "") ? photoId : null;
  } catch {
    return null;
  }
}

export function saveCatPhoto(userId: string, catId: string, photoId: string | null) {
  try {
    const key = storageKey(userId, catId);
    if (photoId === null) localStorage.removeItem(key);
    else localStorage.setItem(key, photoId);
    return true;
  } catch {
    return false;
  }
}

import { ArrowLeft, Cat, Pencil, Plus } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import type { CatProfile, CreateCatInput } from "@anvia/shared";
import { Button } from "@anvia/ui/components/button";
import { useCurrentUser } from "@/modules/auth";
import { catsApi } from "../api/cats.api";
import { saveCatPhoto } from "../cat-photos";
import type { CatInput } from "../schemas/cat.schema";
import { CatEmptyState } from "../components/cat-empty-state";
import { CatFormDialog } from "../components/cat-form-dialog";
import { CatProfileCard } from "../components/cat-profile-card";
import { CatProfileDetails } from "../components/cat-profile-details";

export function CatsPage() {
  const user = useCurrentUser();

  if (user.data) {
    return <CatProfiles key={user.data.id} userId={user.data.id} />;
  }

  return (
    <main className="mx-auto min-h-[75vh] max-w-5xl space-y-3 px-5 py-14">
      {user.isPending ? (
        <p role="status">Memeriksa sesi...</p>
      ) : user.isError ? (
        <>
          <p role="alert">Sesi tidak dapat diperiksa.</p>
          <Button variant="outline" onClick={() => void user.refetch()}>
            Coba lagi
          </Button>
        </>
      ) : (
        <>
          <h1 className="font-heading text-2xl font-semibold">Kucingku</h1>
          <p>Masuk untuk melihat dan mengelola profil kucingmu.</p>
          <Link className="inline-block underline" to="/login">
            Masuk
          </Link>
        </>
      )}
    </main>
  );
}

function CatProfiles({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<{ mode: "create" } | { mode: "edit"; cat: CatProfile } | null>(
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  const queryKey = ["cats", userId] as const;
  const list = useQuery({
    queryKey: [...queryKey, page],
    queryFn: ({ signal }) => catsApi.list(page, signal),
  });
  const refreshList = () => queryClient.invalidateQueries({ queryKey });
  const save = useMutation({
    mutationFn: ({ id, input }: { id?: string; input: CreateCatInput }) =>
      id ? catsApi.update(id, input) : catsApi.create(input),
    onSuccess: refreshList,
  });
  const remove = useMutation({ mutationFn: catsApi.delete, onSuccess: refreshList });
  const deleting = remove.isPending;
  const cats = list.data?.items ?? [];
  const totalPages = list.data?.meta.totalPages;
  const profil = cats.find((cat) => cat.id === selectedId) ?? cats.at(0);

  async function saveCat(data: CatInput) {
    const id = form?.mode === "edit" ? form.cat.id : undefined;
    const cat = await save.mutateAsync({
      id,
      input: {
        ...data,
        birthDate: data.birthDate || null,
        breed: data.breed || null,
        isNeutered: data.isNeutered === "" ? null : data.isNeutered === "yes",
        medicalHistory: data.medicalHistory || null,
      },
    });
    if (!id) setPage(1);
    setSelectedId(cat.id);
    setForm(null);
    toast.success(
      id ? "Profil kucing berhasil diperbarui." : "Profil kucing berhasil ditambahkan.",
    );
  }

  async function handlerDeleteCat() {
    if (!profil || deleting) return;
    try {
      await remove.mutateAsync(profil.id);
      saveCatPhoto(userId, profil.id, null);
      if (cats.length === 1 && page > 1) setPage(page - 1);
      toast.success("Profil kucing berhasil dihapus.");
      setConfirmDelete(false);
      setSelectedId(null);
    } catch {
      toast.error("Gagal menghapus profil kucing. Silakan coba lagi.");
    }
  }

  function startAdding() {
    setForm({ mode: "create" });
    setConfirmDelete(false);
  }

  return (
    <main className="min-h-[75vh] px-5 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-xs text-[#737a70]">
          <ArrowLeft size={14} /> Kembali ke beranda
        </Link>
        <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-[10px] font-semibold tracking-[0.2em] text-[#718567]">
              KENALI SI KECIL LEBIH DEKAT
            </p>
            <h1 className="font-heading text-4xl font-semibold tracking-tight">
              Satu profil, banyak cerita.
            </h1>
            <p className="mt-3 text-sm leading-6 text-[#737a70]">
              Simpan hal-hal kecil yang membuat kucingmu istimewa.
            </p>
          </div>
          {!form && list.isSuccess && (
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={startAdding}
                disabled={deleting || confirmDelete}
                variant="outline"
                className="h-11 rounded-xl border-[#dce1d4] bg-white px-5"
              >
                <Plus size={16} /> Tambah kucing
              </Button>
              {profil && (
                <Button
                  disabled={deleting || confirmDelete}
                  onClick={() => setForm({ mode: "edit", cat: profil })}
                  className="h-11 rounded-xl bg-[#284f3d] px-5 text-white"
                >
                  <Pencil size={16} /> Edit profil
                </Button>
              )}
            </div>
          )}
        </div>
        {cats.length > 1 && !form && (
          <nav aria-label="Pilih kucing" className="mb-6 flex flex-wrap gap-2">
            {cats.map((cat) => (
              <button
                key={cat.id}
                disabled={deleting || confirmDelete}
                aria-pressed={cat.id === profil?.id}
                onClick={() => setSelectedId(cat.id)}
                className="flex items-center gap-2 rounded-xl border border-[#dce1d4] bg-white px-4 py-3 text-sm disabled:opacity-50 aria-pressed:border-[#718567] aria-pressed:bg-[#e9ecdf]"
              >
                <Cat size={16} />
                {cat.name}
              </button>
            ))}
          </nav>
        )}
        {list.isPending && <p role="status">Memuat profil kucing...</p>}
        {list.isError && (
          <div className="space-y-3">
            <p role="alert">Profil kucing gagal dimuat.</p>
            <Button variant="outline" onClick={() => void list.refetch()}>
              Coba lagi
            </Button>
          </div>
        )}
        {list.isSuccess && (
          <div className="mx-auto grid max-w-2xl items-start gap-4 md:grid-cols-[200px_minmax(0,1fr)]">
            <CatProfileCard
              key={profil?.id}
              cat={profil}
              photoDisabled={Boolean(form) || deleting || confirmDelete}
            />
            {profil ? (
              <CatProfileDetails
                profil={profil}
                confirmDelete={confirmDelete}
                deleting={deleting}
                setConfirmDelete={setConfirmDelete}
                onDelete={handlerDeleteCat}
              />
            ) : cats.length === 0 && page === 1 ? (
              <CatEmptyState onCreate={startAdding} />
            ) : null}
          </div>
        )}
        {totalPages !== undefined && (totalPages > 1 || page > 1) && (
          <nav
            aria-label="Halaman profil kucing"
            className="mt-6 flex items-center justify-center gap-4"
          >
            <Button
              variant="outline"
              disabled={page === 1 || Boolean(form) || confirmDelete}
              onClick={() => setPage(Math.min(page - 1, Math.max(1, totalPages)))}
            >
              Sebelumnya
            </Button>
            {page <= totalPages && (
              <span className="text-sm">
                {page} / {totalPages}
              </span>
            )}
            <Button
              variant="outline"
              disabled={page >= totalPages || Boolean(form) || confirmDelete}
              onClick={() => setPage(page + 1)}
            >
              Berikutnya
            </Button>
          </nav>
        )}
        {form && (
          <CatFormDialog
            cat={form.mode === "edit" ? form.cat : undefined}
            onClose={() => setForm(null)}
            onSave={saveCat}
          />
        )}
      </div>
    </main>
  );
}

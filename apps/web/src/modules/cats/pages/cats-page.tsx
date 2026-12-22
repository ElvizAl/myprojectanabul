import { Cat, Plus } from "lucide-react";
import "./cats.css";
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
    <main className="cats-page land-wrap">
      {user.isPending ? (
        <p role="status">Memeriksa sesi...</p>
      ) : user.isError ? (
        <div className="space-y-4">
          <p role="alert">Sesi tidak dapat diperiksa.</p>
          <Button variant="outline" onClick={() => void user.refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : (
        <CatEmptyState />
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
    <main className="cats-page land-wrap">
      {(profil || !list.isSuccess || page > 1) && (
        <header className="cats-heading">
          <h1>Kucingku</h1>
          {list.isSuccess && (
            <Button
              onClick={startAdding}
              disabled={deleting || confirmDelete || Boolean(form)}
              className="cats-action"
            >
              <Plus size={18} />
              Tambah kucing
            </Button>
          )}
        </header>
      )}
      {cats.length > 1 && !form && (
        <nav aria-label="Pilih kucing" className="cats-switch">
          {cats.map((cat) => (
            <button
              key={cat.id}
              disabled={deleting || confirmDelete}
              aria-pressed={cat.id === profil?.id}
              onClick={() => setSelectedId(cat.id)}
              className="cats-choice"
            >
              <Cat size={16} />
              <span>{cat.name}</span>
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
      {list.isSuccess &&
        (profil ? (
          <div className="cats-profile">
            <CatProfileCard
              key={profil.id}
              cat={profil}
              photoDisabled={Boolean(form) || deleting || confirmDelete}
            />
            <CatProfileDetails
              profil={profil}
              confirmDelete={confirmDelete}
              deleting={deleting}
              setConfirmDelete={setConfirmDelete}
              onDelete={handlerDeleteCat}
              onEdit={() => setForm({ mode: "edit", cat: profil })}
            />
          </div>
        ) : page === 1 ? (
          <CatEmptyState onCreate={startAdding} />
        ) : (
          <p>Halaman ini kosong.</p>
        ))}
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
    </main>
  );
}

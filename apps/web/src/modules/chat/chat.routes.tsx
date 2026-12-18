import { createRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useCurrentUser, useLogoutMutation } from "@/modules/auth";
import { catsApi, getCatPhotoUrl, readCatPhoto } from "@/modules/cats";
import { rootRoute } from "@/app/base-routes";
import { ChatPage } from "./pages/chat-page";

function ChatRouteView() {
  const currentUser = useCurrentUser();
  const user = currentUser.data;
  const logoutMutation = useLogoutMutation();
  const navigate = useNavigate();
  const cats = useQuery({
    queryKey: ["cats", user?.id, "chat"],
    enabled: Boolean(user),
    queryFn: ({ signal }) => catsApi.listAll(signal),
  });

  async function handleSignOut() {
    await logoutMutation.mutateAsync();
    toast.success("Berhasil keluar.");
    await navigate({ to: "/" });
  }

  if (currentUser.isPending)
    return <main className="grid min-h-dvh place-items-center text-sm">Memeriksa sesi...</main>;
  if (currentUser.isError)
    return (
      <main className="grid min-h-dvh place-items-center text-sm">
        <div role="alert" className="text-center">
          Tidak dapat terhubung ke layanan akun.
          <br />
          <button
            type="button"
            onClick={() => void currentUser.refetch()}
            className="mt-3 underline"
          >
            Coba lagi
          </button>
        </div>
      </main>
    );
  if (!user)
    return (
      <main className="grid min-h-dvh place-items-center text-sm">
        <div className="text-center">
          Masuk untuk memulai konsultasi.
          <br />
          <Link to="/login" className="mt-3 inline-block underline">
            Masuk
          </Link>
        </div>
      </main>
    );

  return (
    <ChatPage
      key={user.id}
      name={user.name}
      userId={user.id}
      cats={(cats.data ?? []).map(({ id, name, userId }) => ({
        id,
        name,
        photoUrl: getCatPhotoUrl(readCatPhoto(userId, id)),
      }))}
      catsLoading={cats.isPending}
      onRetryCats={cats.isError ? () => void cats.refetch() : undefined}
      onSignOut={handleSignOut}
    />
  );
}

export const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chat",
  component: ChatRouteView,
});

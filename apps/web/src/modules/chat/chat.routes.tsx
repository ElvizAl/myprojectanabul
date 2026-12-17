import { createRoute, useNavigate } from "@tanstack/react-router";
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

  return (
    <ChatPage
      key={user?.id}
      name={user?.name ?? "Cat Parent"}
      initialConversations={[]}
      cats={(cats.data ?? []).map(({ id, name, userId }) => ({
        id,
        name,
        photoUrl: getCatPhotoUrl(readCatPhoto(userId, id)),
      }))}
      catsLoading={currentUser.isPending || Boolean(user && cats.isPending)}
      onRetryCats={
        currentUser.isError
          ? () => void currentUser.refetch()
          : cats.isError
            ? () => void cats.refetch()
            : undefined
      }
      onSignOut={handleSignOut}
    />
  );
}

export const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chat",
  component: ChatRouteView,
});

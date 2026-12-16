import { createRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useCurrentUser, useLogoutMutation } from "@/modules/auth";
import { rootRoute } from "@/app/base-routes";
import { ChatPage } from "./pages/chat-page";

function ChatRouteView() {
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogoutMutation();
  const navigate = useNavigate();

  async function handleSignOut() {
    await logoutMutation.mutateAsync();
    toast.success("Berhasil keluar.");
    await navigate({ to: "/" });
  }

  return (
    <ChatPage
      name={user?.name ?? "Cat Parent"}
      initialConversations={[]}
      cats={[]}
      onSignOut={handleSignOut}
    />
  );
}

export const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chat",
  component: ChatRouteView,
});

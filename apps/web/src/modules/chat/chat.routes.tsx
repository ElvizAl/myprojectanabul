import { createRoute } from "@tanstack/react-router";
import { rootRoute } from "@/app/base-routes";
import { ChatPage } from "./pages/chat-page";

function ChatRouteView() {
  return <ChatPage name="Cat Parent" initialConversations={[]} cats={[]} />;
}

export const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chat",
  component: ChatRouteView,
});

import { Hono } from "hono";
import { authRoute } from "./auth/auth.route";
import { catRoute } from "./cat/cat.route";
import { chatRoute } from "./chat/chat.route";
import { screeningRoute } from "./screening/screening.route";
import { userRoute } from "./user/user.route";

export const modules = new Hono()
  .route("/auth", authRoute)
  .route("/cats", catRoute)
  .route("/chats", chatRoute)
  .route("/screenings", screeningRoute)
  .route("/users", userRoute);

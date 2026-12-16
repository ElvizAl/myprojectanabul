import type { Role } from "@anvia/db";

export type AuthUser = {
  id: string;
  role: Role;
  sessionId: string;
};

export type AuthEnv = {
  Variables: {
    user: AuthUser;
  };
};

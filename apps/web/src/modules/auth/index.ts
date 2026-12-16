export type { AuthUser } from "./api/auth.api";
export { authRouteTree } from "./auth.routes";
export { AuthLayout } from "./components/auth-layout";
export {
  authKeys,
  useCurrentUser,
  useLoginMutation,
  useLogoutMutation,
  useRegisterMutation,
} from "./hooks/use-auth";
export { LoginPage } from "./pages/login-page";
export { RegisterPage } from "./pages/register-page";
export {
  loginSchema,
  registerSchema,
  signUpSchema,
  type LoginInput,
  type RegisterInput,
} from "./schemas/auth.schema";

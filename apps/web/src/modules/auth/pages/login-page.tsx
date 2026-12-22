import { AuthField, AuthSubmit } from "../components/auth-field";
import { Link, useNavigate } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/shared/lib/api-client";
import { useLoginMutation } from "../hooks/use-auth";
import { loginSchema } from "../schemas/auth.schema";
import type { LoginInput } from "../schemas/auth.schema";

export function LoginPage() {
  const navigate = useNavigate();
  const loginMutation = useLoginMutation();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function handlerLoginUser(data: LoginInput) {
    try {
      await loginMutation.mutateAsync(data);
      toast.success("Berhasil masuk!");
      await navigate({ to: "/chat", replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Gagal masuk. Periksa email dan kata sandi."));
    }
  }

  const submitting = isSubmitting || loginMutation.isPending;

  return (
    <>
      <h1>Selamat datang kembali</h1>
      <p className="auth-sub">Masuk untuk melanjutkan konsultasi kucingmu.</p>
      <form onSubmit={handleSubmit(handlerLoginUser)} noValidate>
        <AuthField
          field={register("email")}
          label="Email"
          autoComplete="email"
          placeholder="nama@email.com"
          error={errors.email?.message}
        />
        <AuthField
          field={register("password")}
          label="Kata sandi"
          autoComplete="current-password"
          placeholder="Masukkan kata sandi"
          error={errors.password?.message}
        />
        <AuthSubmit submitting={submitting} label="Masuk" />
      </form>
      <p className="auth-switch">
        Belum punya akun? <Link to="/register">Daftar sekarang</Link>
      </p>
    </>
  );
}

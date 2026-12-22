import { AuthField, AuthSubmit } from "../components/auth-field";
import { Link, useNavigate } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/shared/lib/api-client";
import { useRegisterMutation } from "../hooks/use-auth";
import { registerSchema } from "../schemas/auth.schema";
import type { RegisterInput } from "../schemas/auth.schema";

export function RegisterPage() {
  const navigate = useNavigate();
  const registerMutation = useRegisterMutation();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  async function handlerRegisterUser(data: RegisterInput) {
    try {
      await registerMutation.mutateAsync({
        name: data.name,
        email: data.email,
        password: data.password,
      });
      toast.success("Akun berhasil dibuat! Silakan masuk.");
      await navigate({ to: "/login" });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Gagal mendaftar. Silakan coba lagi."));
    }
  }

  const submitting = isSubmitting || registerMutation.isPending;

  return (
    <>
      <h1>Buat akun</h1>
      <p className="auth-sub">Daftar untuk menyimpan profil dan riwayat konsultasi kucingmu.</p>
      <form className="auth-register" onSubmit={handleSubmit(handlerRegisterUser)} noValidate>
        <AuthField
          field={register("name")}
          label="Nama"
          autoComplete="name"
          placeholder="Nama panggilanmu"
          error={errors.name?.message}
        />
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
          autoComplete="new-password"
          placeholder="Buat kata sandi"
          hint="Minimal 8 karakter dengan huruf besar, huruf kecil, dan angka."
          error={errors.password?.message}
        />
        <AuthField
          field={register("confirmPassword")}
          label="Konfirmasi kata sandi"
          autoComplete="new-password"
          placeholder="Ulangi kata sandi"
          error={errors.confirmPassword?.message}
        />
        <AuthSubmit submitting={submitting} label="Buat akun" />
      </form>
      <p className="auth-switch">
        Sudah punya akun? <Link to="/login">Masuk</Link>
      </p>
    </>
  );
}

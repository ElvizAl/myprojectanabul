import { Link, useNavigate } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@anvia/ui/components/button";
import { Input } from "@anvia/ui/components/input";
import { Label } from "@anvia/ui/components/label";
import { getApiErrorMessage } from "@/shared/lib/api-client";
import { useRegisterMutation } from "../hooks/use-auth";
import { registerSchema } from "../schemas/auth.schema";
import type { RegisterInput } from "../schemas/auth.schema";

export function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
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
      <h1 className="font-heading text-[34px] font-semibold tracking-tight">
        Jadi bagian dari ceritanya.
      </h1>

      <p className="mt-3 mb-8 text-sm leading-7 text-[#737a70]">
        Buat akun untuk memulai perjalanan bersama AnabulCare.
      </p>

      <form className="space-y-5" onSubmit={handleSubmit(handlerRegisterUser)} noValidate>
        <div className="space-y-2">
          <Label htmlFor="name">Nama kamu</Label>
          <Input
            id="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "name-error" : undefined}
            autoComplete="name"
            placeholder="Nama panggilanmu"
            required
            maxLength={100}
            className="h-12 rounded-lg border-[#dce1d4] bg-white px-4 text-sm focus-visible:border-[#718567] focus-visible:ring-[#718567]/30 md:text-sm"
            {...register("name")}
          />
          <p id="name-error" aria-live="polite" className="text-xs text-red-700">
            {errors.name?.message}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            type="email"
            autoComplete="email"
            placeholder="kamu@email.com"
            required
            maxLength={254}
            className="h-12 rounded-lg border-[#dce1d4] bg-white px-4 text-sm focus-visible:border-[#718567] focus-visible:ring-[#718567]/30 md:text-sm"
            {...register("email")}
          />
          <p id="email-error" aria-live="polite" className="text-xs text-red-700">
            {errors.email?.message}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Kata sandi</Label>
          <div className="relative">
            <Input
              id="password"
              aria-invalid={!!errors.password}
              aria-describedby="password-hint password-error"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              required
              minLength={8}
              maxLength={128}
              className="h-12 rounded-lg border-[#dce1d4] bg-white px-4 pr-12 text-sm focus-visible:border-[#718567] focus-visible:ring-[#718567]/30 md:text-sm"
              {...register("password")}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 rounded-md text-[#737a70]"
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </Button>
          </div>
          <p id="password-error" aria-live="polite" className="text-xs text-red-700">
            {errors.password?.message}
          </p>
          <p id="password-hint" className="text-xs leading-5 text-[#737a70]">
            Minimal 8 karakter, dengan huruf besar, huruf kecil, dan angka.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Konfirmasi kata sandi</Label>
          <Input
            id="confirmPassword"
            aria-invalid={!!errors.confirmPassword}
            aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Ulangi kata sandi"
            required
            minLength={8}
            maxLength={128}
            className="h-12 rounded-lg border-[#dce1d4] bg-white px-4 text-sm focus-visible:border-[#718567] focus-visible:ring-[#718567]/30 md:text-sm"
            {...register("confirmPassword")}
          />
          <p id="confirmPassword-error" aria-live="polite" className="text-xs text-red-700">
            {errors.confirmPassword?.message}
          </p>
        </div>

        <Button
          type="submit"
          className="h-12 w-full cursor-pointer gap-2 rounded-lg bg-[#284f3d] text-sm text-white hover:bg-[#3c664e] disabled:cursor-not-allowed disabled:opacity-70"
          disabled={submitting}
        >
          {submitting ? (
            <>
              Mendaftarkan...
              <Loader2 className="size-4 animate-spin" />
            </>
          ) : (
            <>
              Buat akun
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-[#737a70]">
        Sudah punya akun?{" "}
        <Link
          to="/login"
          className="font-semibold text-[#284f3d] underline-offset-4 hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </>
  );
}

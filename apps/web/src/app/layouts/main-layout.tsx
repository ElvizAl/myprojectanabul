import { Outlet, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useCurrentUser, useLogoutMutation } from "@/modules/auth";
import { LandingFooter, LandingHeader } from "@/shared/components";

export function MainLayout() {
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogoutMutation();
  const navigate = useNavigate();

  async function handleSignOut() {
    await logoutMutation.mutateAsync();
    toast.success("Berhasil keluar.");
    await navigate({ to: "/" });
  }

  return (
    <div
      id="beranda"
      className="min-h-screen bg-[#fcfbf7] font-sans text-[#253e32] motion-reduce:**:transition-none [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-[#a6b784]"
    >
      <LandingHeader user={user ?? null} onSignOut={handleSignOut} />
      <Outlet />
      <LandingFooter />
    </div>
  );
}

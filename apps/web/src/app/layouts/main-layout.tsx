import { Outlet } from "@tanstack/react-router";
import { LandingFooter, LandingHeader } from "@/shared/components";

export function MainLayout() {
  return (
    <div
      id="beranda"
      className="min-h-screen bg-[#fcfbf7] font-sans text-[#253e32] motion-reduce:**:transition-none [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-[#a6b784]"
    >
      <LandingHeader />
      <Outlet />
      <LandingFooter />
    </div>
  );
}

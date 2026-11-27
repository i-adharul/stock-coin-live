import { Navigate, Outlet } from "react-router";
import Logo from "../components/Logo";

export default function AuthLayout() {
  if (localStorage.getItem("access_token")) {
    return <Navigate to="/markets" />;
  }

  return (
    <div className="min-h-screen bg-base-100 flex flex-col">
      <header className="border-b border-base-300">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center">
          <Logo />
        </div>
      </header>

      <main className="flex-1 grid place-items-center px-4 py-8 sm:py-16">
        <div className="w-full max-w-[460px] bg-base-200 border border-base-300 rounded-xl p-6 sm:p-10">
          <Outlet />
        </div>
      </main>

      <footer className="border-t border-base-300 py-6 text-center text-sm text-muted">
        Bukan saran investasi · Proyek portofolio
      </footer>
    </div>
  );
}

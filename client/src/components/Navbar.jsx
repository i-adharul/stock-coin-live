import { Link, useNavigate } from "react-router";
import Logo from "./Logo";

export default function Navbar() {
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.clear();
    navigate("/");
  }

  return (
    <nav className="sticky top-0 z-40 bg-base-100 border-b border-base-300">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <Link to="/markets">
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          <span className="hidden md:inline text-sm text-muted px-2">{localStorage.getItem("email")}</span>
          <button className="btn btn-ghost btn-sm text-muted" onClick={handleLogout}>
            Keluar
          </button>
        </div>
      </div>
    </nav>
  );
}

import { useState } from "react";
import { Link, useNavigate } from "react-router";
import http from "../helpers/http";
import { errorMessage, showSuccess } from "../helpers/alert";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setLoading(true);
      setError("");
      await http.post("/register", { email, password });

      await showSuccess("Akun berhasil dibuat", "Silakan masuk dengan email dan password Anda.");
      navigate("/login");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Daftar</h1>
        <p className="text-muted mt-2">Buat akun untuk menyimpan watchlist sendiri.</p>
      </div>

      <form className="space-y-5 mt-8" onSubmit={handleSubmit}>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Email</span>
          <input
            type="email"
            className="input w-full bg-base-100"
            placeholder="nama@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Password</span>
          <input
            type="password"
            className="input w-full bg-base-100"
            placeholder="Minimal 5 karakter"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="border border-error/40 bg-error/10 rounded-lg p-3 text-sm">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading && <span className="loading loading-spinner loading-sm" />}
          {loading ? "Memproses..." : "Daftar"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Sudah punya akun?
        <Link to="/login" className="text-primary font-semibold ml-1">
          Masuk
        </Link>
      </p>
    </>
  );
}

import { useState } from "react";
import { Link, useNavigate } from "react-router";
import http from "../helpers/http";
import { errorMessage } from "../helpers/alert";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(""); // "demo", "login", or ""
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  async function login(url, body) {
    try {
      setLoading(body ? "login" : "demo");
      setError(null);
      const { data } = await http.post(url, body);
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("email", data.email);
      navigate("/markets");
    } catch (err) {
      if (body) {
        setError({ title: "Gagal masuk", text: errorMessage(err) });
      } else {
        setError({
          title: "Demo sedang tidak tersedia",
          text: "Coba lagi sebentar lagi, atau masuk dengan email dan password.",
        });
      }
    } finally {
      setLoading("");
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    login("/login", { email, password });
  }

  return (
    <>
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Masuk</h1>
        <p className="text-muted mt-2">Pantau saham AS dan kripto dengan harga yang bergerak langsung.</p>
      </div>

      <div className="mt-8 bg-base-300/40 border-l-4 border-primary rounded-lg p-5">
        <p className="text-xs font-semibold tracking-widest text-primary">AKSES DEMO</p>
        <button
          type="button"
          className="btn btn-primary w-full mt-3"
          disabled={loading !== ""}
          onClick={() => login("/demo-login")}
        >
          {loading === "demo" && <span className="loading loading-spinner loading-sm" />}
          {loading === "demo" ? "Menyiapkan akun demo..." : "Coba sebagai Demo"}
        </button>
        <p className="text-sm text-muted mt-3">Tanpa password. Watchlist demo sudah berisi 2 saham dan 2 koin.</p>
      </div>

      {error && (
        <div role="alert" className="mt-6 border border-error/40 bg-error/10 rounded-lg p-4 text-sm">
          <p className="font-semibold text-error">{error.title}</p>
          <p className="mt-1">{error.text}</p>
        </div>
      )}

      <div className="divider text-sm text-muted my-6">atau</div>

      <form className="space-y-5" onSubmit={handleSubmit}>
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
            placeholder="Masukkan password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button type="submit" className="btn w-full bg-base-100 border-base-300" disabled={loading !== ""}>
          {loading === "login" && <span className="loading loading-spinner loading-sm" />}
          {loading === "login" ? "Memeriksa..." : "Masuk"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Belum punya akun?
        <Link to="/register" className="text-primary font-semibold ml-1">
          Daftar
        </Link>
      </p>
      <p className="mt-6 pt-5 border-t border-base-300 text-center text-xs text-muted">
        Data demo direset setiap hari pukul 03.00 WIB.
      </p>
    </>
  );
}

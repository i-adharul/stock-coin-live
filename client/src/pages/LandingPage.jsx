import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import Logo from "../components/Logo";
import { startDemo } from "../helpers/http";
import { showError } from "../helpers/alert";

const GITHUB = "https://github.com/i-adharul/stock-coin-live";

const problems = [
  ["Berita dan angka sulit dibaca cepat", "Investor pemula mengikuti saham AS dan kripto, tapi beritanya berbahasa Inggris dan angkanya mentah."],
  ["Harus refresh berulang kali", "Mengecek harga berarti membuka beberapa situs dan menekan refresh terus-menerus."],
];
const features = [
  ["Harga bergerak tanpa refresh", "Harga baru dikirim langsung ke browser lewat Socket.IO dan berkedip hijau atau merah saat berubah."],
  ["Saham dan kripto di satu layar", "20 saham besar AS dan 5 koin. Saat bursa AS tutup, tab Koin tetap bergerak 24 jam."],
  ["Ringkasan AI berbahasa Indonesia", "Setiap aset punya ringkasan singkat dari Gemini berdasarkan harga dan berita terbaru."],
  ["Watchlist pribadi", "Tandai bintang pada saham dan koin favorit, lalu pantau semuanya di satu halaman."],
];
const steps = [
  ["Masuk dengan satu klik", "Pakai akun demo tanpa password. Watchlist demo sudah berisi 2 saham dan 2 koin."],
  ["Lihat harga bergerak", "Pilih tab Saham atau Koin. Harga diperbarui otomatis tiap 30 detik."],
  ["Buka aset untuk ringkasan AI", "Halaman detail menampilkan harga, berita terbaru, dan ringkasan AI."],
];
const faqs = [
  ["Kenapa harga saham tidak bergerak siang hari?", "Bursa saham AS buka pukul 21.30–04.00 WIB (20.30–03.00 WIB saat musim panas AS). Di luar jam itu yang tampil adalah harga penutupan terakhir, sementara kripto tetap bergerak 24 jam."],
  ["Apakah ini saran investasi?", "Bukan. Ini proyek portofolio; data dan ringkasan AI hanya untuk informasi."],
  ["Apakah data demo direset?", "Ya, setiap hari pukul 03.00 WIB semua data kembali ke awal, termasuk akun yang baru didaftarkan."],
  ["Dari mana datanya?", "Harga dan berita saham dari Finnhub, harga koin dari CoinGecko, ringkasan dari Gemini."],
];
const diagram = `Finnhub, CoinGecko ─► poller (tiap 30 detik, hanya saat ada pengunjung)
                          │
                          ▼
                        Redis ─► Socket.IO "prices" ─► browser
Gemini ─► ringkasan AI ─► Redis (disimpan 6 jam)
PostgreSQL: User, Asset, Watchlist`;

function Section({ id, label, title, children, dark }) {
  return (
    <section id={id} className={dark ? "bg-black/40 border-y border-base-300" : ""}>
      <div className="max-w-6xl mx-auto px-4 py-14 sm:py-20">
        <p className="text-xs font-semibold tracking-widest text-primary uppercase">{label}</p>
        <h2 className="text-2xl sm:text-3xl font-bold mt-2 mb-8">{title}</h2>
        {children}
      </div>
    </section>
  );
}

const cardList = (items, numbered) =>
  items.map(([title, text], i) => (
    <div key={title} className="bg-base-200 border border-base-300 rounded-xl p-5">
      {numbered && <p className="text-xs font-semibold text-primary mb-2">LANGKAH {i + 1}</p>}
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm text-muted mt-2">{text}</p>
    </div>
  ));

export default function LandingPage() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (localStorage.getItem("access_token")) return <Navigate to="/markets" />;

  async function tryDemo() {
    try {
      setLoading(true);
      await startDemo();
      navigate("/markets");
    } catch (err) {
      showError(err);
      setLoading(false);
    }
  }

  const demoButton = (
    <button className="btn btn-primary" disabled={loading} onClick={tryDemo}>
      {loading && <span className="loading loading-spinner loading-sm" />}
      Coba sebagai Demo
    </button>
  );

  return (
    <div className="min-h-screen bg-base-100">
      <header className="sticky top-0 z-40 bg-base-100/90 backdrop-blur border-b border-base-300">
        <nav className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Logo />
          <div className="hidden md:flex gap-6 text-sm text-muted">
            <a href="#fitur">Fitur</a>
            <a href="#cara-kerja">Cara kerja</a>
            <a href="#di-balik-layar">Di balik layar</a>
            <a href="#faq">FAQ</a>
          </div>
          <button className="btn btn-sm btn-primary" disabled={loading} onClick={tryDemo}>
            Coba demo
          </button>
        </nav>
      </header>

      <section className="max-w-6xl mx-auto px-4 py-16 sm:py-24">
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight max-w-3xl">
          Harga saham AS dan kripto, <span className="text-primary">bergerak langsung</span> di layar.
        </h1>
        <p className="text-lg text-muted mt-5 max-w-2xl">
          Pantau 20 saham besar AS dan 5 koin kripto tanpa refresh, plus ringkasan AI berbahasa Indonesia. Bukan saran investasi.
        </p>
        <div className="flex flex-wrap gap-3 mt-8">
          {demoButton}
          <a href={GITHUB} target="_blank" rel="noopener noreferrer" className="btn btn-outline border-base-300">
            Lihat kode di GitHub
          </a>
        </div>
      </section>

      <Section label="Masalah" title="Masalah yang diselesaikan">
        <div className="grid sm:grid-cols-2 gap-4">{cardList(problems)}</div>
      </Section>
      <Section id="fitur" label="Fitur" title="Yang bisa dilakukan Stock & Coin Live">
        <div className="grid sm:grid-cols-2 gap-4">{cardList(features)}</div>
      </Section>
      <Section id="cara-kerja" label="Alur" title="Cara kerja">
        <div className="grid md:grid-cols-3 gap-4">{cardList(steps, true)}</div>
      </Section>

      <Section id="di-balik-layar" label="Untuk reviewer teknis" title="Di balik layar" dark>
        <p className="text-muted max-w-2xl">
          Satu poller mengambil harga untuk semua pengunjung dan berhenti saat tidak ada yang membuka aplikasi, jadi kuota API gratis tetap aman.
        </p>
        <pre className="bg-base-200 border border-base-300 rounded-xl p-5 mt-6 text-xs sm:text-sm overflow-x-auto">{diagram}</pre>
        <p className="text-sm text-muted mt-6">
          Node.js · Express · Socket.IO · Redis · PostgreSQL · Sequelize · React · Redux · Tailwind · Finnhub · CoinGecko · Gemini · Jest
        </p>
        <a href={GITHUB} target="_blank" rel="noopener noreferrer" className="btn btn-outline border-base-300 mt-6">
          Lihat kode di GitHub
        </a>
      </Section>

      <Section id="faq" label="FAQ" title="Pertanyaan yang sering diajukan">
        <div className="space-y-3 max-w-3xl">
          {faqs.map(([question, answer]) => (
            <details key={question} className="bg-base-200 border border-base-300 rounded-xl p-4">
              <summary className="font-semibold cursor-pointer">{question}</summary>
              <p className="text-muted mt-2">{answer}</p>
            </details>
          ))}
        </div>
      </Section>

      <section className="max-w-6xl mx-auto px-4 pb-16">
        <div className="bg-base-200 border border-primary/30 rounded-xl p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <h2 className="text-2xl font-bold">Coba Stock & Coin Live sekarang</h2>
            <p className="text-muted mt-1">Masuk dengan satu klik, tanpa daftar dan tanpa password.</p>
          </div>
          {demoButton}
        </div>
      </section>

      <footer className="border-t border-base-300 py-6 text-center text-sm text-muted">
        Bukan saran investasi · Data dari Finnhub dan CoinGecko · Proyek portofolio
      </footer>
    </div>
  );
}

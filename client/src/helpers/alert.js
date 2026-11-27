import Swal from "sweetalert2";

// The API answers in English (api_doc.md); the UI shows Indonesian. Unknown messages are shown as-is.
const messages = {
  "Email is required": "Email wajib diisi.",
  "Invalid email format": "Format email tidak valid.",
  "Email must be unique": "Email sudah terdaftar.",
  "Password is required": "Password wajib diisi.",
  "Password must be at least 5 characters": "Password minimal 5 karakter.",
  "Invalid email/password": "Email atau password salah.",
  "Not found": "Data tidak ditemukan.",
  "Invalid token": "Sesi Anda berakhir, silakan masuk lagi.",
  "Internal server error": "Terjadi kesalahan di server. Coba lagi sebentar.",
  "Asset is already in your watchlist": "Aset ini sudah ada di watchlist Anda.",
  "Asset is not in your watchlist": "Aset ini sudah tidak ada di watchlist Anda.",
  "Asset not found": "Aset tidak ditemukan.",
};

// Sector names in the data are English too.
export const sectorNames = {
  Technology: "Teknologi",
  Communication: "Komunikasi",
  Consumer: "Konsumer",
  Financial: "Keuangan",
  Healthcare: "Kesehatan",
  Energy: "Energi",
};

export function errorMessage(err) {
  const message = err.response?.data?.message;
  if (!message) return "Tidak bisa terhubung ke server. Coba lagi sebentar.";
  return messages[message] || message;
}

// A small toast in the corner, so a failed star click does not block the page.
export function showError(err) {
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "error",
    text: errorMessage(err),
    timer: 4000,
    showConfirmButton: false,
    background: "#131a22",
    color: "#e6edf3",
  });
}

export function showSuccess(title, text) {
  return Swal.fire({ icon: "success", title, text, background: "#131a22", color: "#e6edf3", confirmButtonColor: "#f59e0b" });
}

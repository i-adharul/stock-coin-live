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

export function showSuccess(title, text) {
  return Swal.fire({ icon: "success", title, text, background: "#131a22", color: "#e6edf3", confirmButtonColor: "#f59e0b" });
}

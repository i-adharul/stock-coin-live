import Swal from "sweetalert2";

// The API answers in English (api_doc.md); the UI shows Indonesian. Unknown messages are shown as-is.
const messages = {
  "Not found": "Demo sedang tidak tersedia. Coba lagi sebentar lagi.",
  "Internal server error": "Terjadi kesalahan di server. Coba lagi sebentar.",
}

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

// A small toast in the corner, so an error does not block the page.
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

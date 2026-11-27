// Prices and changes of small coins (XRP) need more decimals; percentages always have 2.
export function formatNumber(value, sign, percent) {
  if (value == null) return "—";
  const digits = !percent && Math.abs(value) < 1 && value !== 0 ? 4 : 2;
  const text = Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: digits });
  if (!sign) return text;
  return (value < 0 ? "−" : "+") + text;
}

export function formatPercent(value) {
  return value == null ? "—" : `${formatNumber(value, true, true)}%`;
}

export function formatMarketCap(value) {
  if (value == null) return "—";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2 });
}

export function colorOf(value) {
  if (value == null || value === 0) return "text-muted";
  return value > 0 ? "text-up" : "text-down";
}

export function timeAgo(iso) {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  const format = new Intl.RelativeTimeFormat("id", { numeric: "auto" });
  if (Math.abs(minutes) < 60) return format.format(minutes, "minute");
  if (Math.abs(minutes) < 24 * 60) return format.format(Math.round(minutes / 60), "hour");
  return format.format(Math.round(minutes / (24 * 60)), "day");
}

// VX-05: a price older than this means the poller could not refresh it (CoinGecko itself runs 1–5 minutes behind).
export function staleWarning(updatedAt) {
  if (!updatedAt || Date.now() - new Date(updatedAt).getTime() < 10 * 60 * 1000) return null;
  return `Data terakhir ${timeAgo(updatedAt)}`;
}

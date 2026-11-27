// Prices and changes of small coins (XRP) need more decimals; percentages always have 2.
export function formatNumber(value, sign, percent) {
  if (value == null) return "—";
  const digits = !percent && Math.abs(value) < 1 && value !== 0 ? 4 : 2;
  const text = Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: digits });
  if (!sign) return text;
  return (value < 0 ? "−" : "+") + text;
}

// Short market cap, for example "$1.24T".
export function formatMarketCap(value) {
  if (value == null) return "—";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2 });
}

export function colorOf(value) {
  if (value == null || value === 0) return "text-muted";
  return value > 0 ? "text-up" : "text-down";
}

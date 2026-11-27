import { sectorNames } from "../helpers/alert";

// Prices and changes of small coins (XRP) need more decimals; percentages always have 2.
function formatNumber(value, sign, percent) {
  if (value == null) return "—";
  const digits = !percent && Math.abs(value) < 1 && value !== 0 ? 4 : 2;
  const text = Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: digits });
  if (!sign) return text;
  return (value < 0 ? "−" : "+") + text;
}

// Short market cap for the coin tab, for example "$1.24T".
function formatMarketCap(value) {
  if (value == null) return "—";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2 });
}

function colorOf(value) {
  if (value == null || value === 0) return "text-muted";
  return value > 0 ? "text-up" : "text-down";
}

// One markup for every width: a table-like grid on large screens, compact cards on phones.
export default function AssetTable({ assets, type, footer }) {
  const columns = "grid grid-cols-[1fr_auto] lg:grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-x-4 items-center";

  return (
    <div className="lg:bg-base-200 lg:border lg:border-base-300 rounded-xl">
      <div className={`${columns} hidden lg:grid px-5 py-3 border-b border-base-300 text-xs font-semibold tracking-wider text-muted uppercase`}>
        <span>Aset</span>
        <span className="text-right">Harga (USD)</span>
        <span className="text-right">{type === "coin" ? "Perubahan 24 jam" : "Perubahan"}</span>
        <span className="text-right">Perubahan %</span>
        <span className="pl-6">{type === "coin" ? "Kapitalisasi pasar" : "Sektor"}</span>
      </div>

      <div className="space-y-2 lg:space-y-0">
        {assets.map((asset) => (
          <div
            // A new key on every price change replays the flash animation.
            key={`${asset.symbol}-${asset.price}`}
            className={`${columns} px-4 lg:px-5 py-3 bg-base-200 lg:bg-transparent border border-base-300 lg:border-0 lg:border-b lg:last:border-b-0 rounded-xl lg:rounded-none ${asset.flash ? `flash-${asset.flash}` : ""}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {asset.logoUrl ? (
                <img src={asset.logoUrl} alt="" className="w-8 h-8 rounded-full bg-white object-contain shrink-0" />
              ) : (
                <span className="w-8 h-8 rounded-full bg-base-300 grid place-items-center text-xs font-bold shrink-0">
                  {asset.symbol[0]}
                </span>
              )}
              <div className="min-w-0">
                <p className="font-bold">{asset.symbol}</p>
                <p className="text-sm text-muted truncate">{asset.name}</p>
              </div>
            </div>

            <div className="text-right tabular-nums">
              <p className="font-semibold">{formatNumber(asset.price)}</p>
              <p className={`text-sm lg:hidden ${colorOf(asset.changePercent)}`}>
                {asset.changePercent == null ? "—" : `${formatNumber(asset.changePercent, true, true)}%`}
              </p>
            </div>
            <p className={`hidden lg:block text-right tabular-nums ${colorOf(asset.change)}`}>{formatNumber(asset.change, true)}</p>
            <p className={`hidden lg:block text-right tabular-nums ${colorOf(asset.changePercent)}`}>
              {asset.changePercent == null ? "—" : `${formatNumber(asset.changePercent, true, true)}%`}
            </p>
            <p className="hidden lg:block pl-6 tabular-nums">
              {asset.type === "coin"
                ? formatMarketCap(asset.marketCap)
                : asset.sector && <span className="badge badge-sm bg-base-300 border-0">{sectorNames[asset.sector] || asset.sector}</span>}
            </p>
          </div>
        ))}
      </div>

      {footer && <p className="px-5 py-3 text-sm text-muted lg:border-t lg:border-base-300">{footer}</p>}
    </div>
  );
}

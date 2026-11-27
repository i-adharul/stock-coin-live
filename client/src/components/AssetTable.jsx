import { Link } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { addToWatchlist, removeFromWatchlist } from "../features/watchlistSlice";
import { sectorNames } from "../helpers/alert";
import { formatNumber, formatMarketCap, colorOf } from "../helpers/format";

// Watchlist star, used in the table rows and (with a label) on the detail page.
export function StarButton({ assetId, withLabel }) {
  const dispatch = useDispatch();
  const { data, busy } = useSelector((state) => state.watchlist);
  const starred = data.some((el) => el.AssetId === assetId);
  const label = starred ? "Hapus dari watchlist" : "Tambah ke watchlist";

  function handleClick(e) {
    // The table row is a link to the detail page; the star must not open it.
    e.preventDefault();
    e.stopPropagation();
    dispatch(starred ? removeFromWatchlist(assetId) : addToWatchlist(assetId));
  }

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={busy.includes(assetId)}
      onClick={handleClick}
      className={withLabel ? "btn btn-sm btn-outline border-primary/50 text-primary gap-2" : "btn btn-ghost btn-sm btn-square"}
    >
      <svg viewBox="0 0 24 24" className={`w-5 h-5 ${starred ? "text-primary" : "text-muted"}`} fill={starred ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
      </svg>
      {withLabel && label}
    </button>
  );
}

// One markup for every width: a table-like grid on large screens, compact cards on phones.
export default function AssetTable({ assets, type, footer }) {
  const columns = "grid grid-cols-[auto_1fr_auto] lg:grid-cols-[auto_2fr_1fr_1fr_1fr_1fr] gap-x-3 lg:gap-x-4 items-center";

  return (
    <div className="lg:bg-base-200 lg:border lg:border-base-300 rounded-xl">
      <div className={`${columns} hidden lg:grid px-5 py-3 border-b border-base-300 text-xs font-semibold tracking-wider text-muted uppercase`}>
        <span className="w-8" />
        <span>Aset</span>
        <span className="text-right">Harga (USD)</span>
        <span className="text-right">{type === "coin" ? "Perubahan 24 jam" : "Perubahan"}</span>
        <span className="text-right">Perubahan %</span>
        <span className="pl-6">{type === "coin" ? "Kapitalisasi pasar" : "Sektor"}</span>
      </div>

      <div className="space-y-2 lg:space-y-0">
        {assets.map((asset) => (
          <Link
            to={`/assets/${asset.symbol}`}
            // A new key on every price change replays the flash animation.
            key={`${asset.symbol}-${asset.price}`}
            className={`${columns} hover:bg-base-300/40 px-4 lg:px-5 py-3 bg-base-200 lg:bg-transparent border border-base-300 lg:border-0 lg:border-b lg:last:border-b-0 rounded-xl lg:rounded-none ${asset.flash ? `flash-${asset.flash}` : ""}`}
          >
            <StarButton assetId={asset.id} />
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
              {asset.type === "coin" && <p className="text-xs text-muted lg:hidden">Kap. {formatMarketCap(asset.marketCap)}</p>}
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
          </Link>
        ))}
      </div>

      {footer && <p className="px-5 py-3 text-sm text-muted lg:border-t lg:border-base-300">{footer}</p>}
    </div>
  );
}

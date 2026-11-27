import { useEffect } from "react";
import { Link } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { fetchWatchlist, removeFromWatchlist, applyPrices } from "../features/watchlistSlice";
import socket from "../helpers/socket";
import { formatNumber, colorOf } from "../helpers/format";

export default function WatchlistPage() {
  const { data, loaded, busy } = useSelector((state) => state.watchlist);
  const dispatch = useDispatch();

  useEffect(() => {
    // Fresh prices on every visit, then live updates from the same "prices" event as the other pages.
    dispatch(fetchWatchlist());
    const onPrices = (items) => dispatch(applyPrices(items));
    socket.on("prices", onPrices);
    socket.connect();
    return () => {
      socket.off("prices", onPrices);
      socket.disconnect();
    };
  }, [dispatch]);

  function handleRemove(e, assetId) {
    // The row is a link to the detail page; removing must not open it.
    e.preventDefault();
    dispatch(removeFromWatchlist(assetId));
  }

  const columns = "grid grid-cols-[1fr_auto_auto] lg:grid-cols-[2fr_1fr_1fr_1fr_auto] gap-x-3 lg:gap-x-4 items-center";

  let content;
  if (!loaded) {
    content = (
      <div className="space-y-2" aria-label="Memuat">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="skeleton h-14 w-full rounded-xl bg-base-200" />
        ))}
      </div>
    );
  } else if (data.length === 0) {
    content = (
      <div className="max-w-xl mx-auto bg-base-200 border border-base-300 rounded-xl p-8 sm:p-12 text-center">
        <span className="w-20 h-20 mx-auto rounded-full bg-primary/10 border border-primary/30 text-primary grid place-items-center">
          <svg viewBox="0 0 24 24" className="w-9 h-9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
          </svg>
        </span>
        <p className="text-xl sm:text-2xl font-bold mt-6">Belum ada aset di watchlist</p>
        <p className="text-muted mt-2">Tandai bintang di halaman Pasar atau di halaman detail untuk menyimpan saham dan koin di sini.</p>
        <Link to="/markets" className="btn btn-primary mt-6">
          Jelajahi pasar
        </Link>
      </div>
    );
  } else {
    content = (
      <>
        <div className="lg:bg-base-200 lg:border lg:border-base-300 rounded-xl">
          <div className={`${columns} hidden lg:grid px-5 py-3 border-b border-base-300 text-xs font-semibold tracking-wider text-muted uppercase`}>
            <span>Aset</span>
            <span>Jenis</span>
            <span className="text-right">Harga (USD)</span>
            <span className="text-right">Perubahan %</span>
            <span className="w-8" />
          </div>
          <div className="space-y-2 lg:space-y-0">
            {data.map((el) => (
              <Link
                key={`${el.id}-${el.Asset.price}`}
                to={`/assets/${el.Asset.symbol}`}
                className={`${columns} px-4 lg:px-5 py-3 bg-base-200 lg:bg-transparent border border-base-300 lg:border-0 lg:border-b lg:last:border-b-0 rounded-xl lg:rounded-none hover:bg-base-300/40 ${el.flash ? `flash-${el.flash}` : ""}`}
              >
                <div className="min-w-0">
                  <p className="font-bold">{el.Asset.symbol}</p>
                  <p className="text-sm text-muted truncate">{el.Asset.name}</p>
                </div>
                <span className="hidden lg:block">
                  <span className="badge badge-sm bg-base-300 border-0">{el.Asset.type === "coin" ? "Koin" : "Saham"}</span>
                </span>
                <div className="text-right tabular-nums">
                  <p className="font-semibold">{formatNumber(el.Asset.price)}</p>
                  <p className={`text-sm lg:hidden ${colorOf(el.Asset.changePercent)}`}>
                    {el.Asset.changePercent == null ? "—" : `${formatNumber(el.Asset.changePercent, true, true)}%`}
                  </p>
                </div>
                <p className={`hidden lg:block text-right tabular-nums ${colorOf(el.Asset.changePercent)}`}>
                  {el.Asset.changePercent == null ? "—" : `${formatNumber(el.Asset.changePercent, true, true)}%`}
                </p>
                <button
                  type="button"
                  aria-label={`Hapus ${el.Asset.symbol} dari watchlist`}
                  title="Hapus dari watchlist"
                  disabled={busy.includes(el.AssetId)}
                  onClick={(e) => handleRemove(e, el.AssetId)}
                  className="btn btn-ghost btn-sm btn-square text-muted hover:text-down"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                  </svg>
                </button>
              </Link>
            ))}
          </div>
        </div>
        <p className="text-sm text-muted">Tambah aset dengan menandai bintang di halaman Pasar atau di halaman detail.</p>
      </>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold">Watchlist saya</h1>
        {loaded && <span className="badge border-primary/40 text-primary bg-primary/10">{data.length} aset</span>}
      </div>
      {content}
    </div>
  );
}

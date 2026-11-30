import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAssets, applyPrices } from "../features/assetSlice";
import AssetTable from "../components/AssetTable";
import { sectorNames } from "../helpers/alert";
import socket from "../helpers/socket";
import { staleWarning } from "../helpers/format";

// "Senin 21.30–04.00" in WIB. A trading day is always 6.5 hours, so the close follows from the open,
// and the WIB hours are right with and without US daylight saving time.
function marketHours(opensAt) {
  const open = new Date(opensAt);
  const close = new Date(open.getTime() + 6.5 * 60 * 60 * 1000);
  const wib = { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" };
  const day = open.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", weekday: "long" });
  return `${day} ${open.toLocaleTimeString("id-ID", wib)}–${close.toLocaleTimeString("id-ID", wib)}`;
}

export default function MarketsPage() {
  const { data, market, error } = useSelector((state) => state.asset);
  const dispatch = useDispatch();
  const [chosenTab, setTab] = useState(null);
  const [sector, setSector] = useState("");
  const [connected, setConnected] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    dispatch(fetchAssets());

    const onPrices = (items) => dispatch(applyPrices(items));
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    socket.on("prices", onPrices);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.connect();

    const timer = setInterval(() => setNow(Date.now()), 1000);

    return () => {
      socket.off("prices", onPrices);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
      clearInterval(timer);
    };
  }, [dispatch]);

  // VX-03: until the user picks a tab, show coins while the US market is closed (coins trade 24 hours).
  const tab = chosenTab || (market && !market.usStockOpen ? "coin" : "stock");
  const stocks = data.filter((el) => el.type === "stock");
  const coins = data.filter((el) => el.type === "coin");
  const shown = tab === "stock" ? stocks.filter((el) => !sector || el.sector === sector) : coins;
  // Stock prices are expected to be old while the market is closed, so only coins (always) and open-market stocks warn.
  const newest = (list) => list.reduce((max, el) => (el.updatedAt && el.updatedAt > max ? el.updatedAt : max), "");
  const stale = tab === "coin" ? staleWarning(newest(coins)) : market?.usStockOpen ? staleWarning(newest(stocks)) : null;
  // Age of the newest provider price on this tab, so it survives page changes; closed-market stocks show no age.
  const lastPrice = tab === "coin" ? newest(coins) : market?.usStockOpen ? newest(stocks) : "";
  const seconds = lastPrice ? Math.max(0, Math.round((now - new Date(lastPrice).getTime()) / 1000)) : null;
  const age = seconds < 60 ? `${seconds} detik` : `${Math.floor(seconds / 60)} menit`;

  const tabClass = (name) => `btn btn-sm gap-2 ${tab === name ? "btn-primary" : "btn-ghost"}`;
  const pillClass = (name) => `btn btn-xs sm:btn-sm shrink-0 ${sector === name ? "btn-primary" : "bg-base-200 border-base-300"}`;

  let content;
  if (data.length === 0 && !error) {
    content = (
      <div className="space-y-2" aria-label="Memuat">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="skeleton h-14 w-full rounded-xl bg-base-200" />
        ))}
      </div>
    );
  } else if (error && data.length === 0) {
    content = (
      <div role="alert" className="bg-base-200 border border-base-300 rounded-xl p-8 text-center">
        <p className="font-semibold">Data pasar gagal dimuat</p>
        <p className="text-sm text-muted mt-1">{error}</p>
        <button className="btn btn-primary btn-sm mt-4" onClick={() => dispatch(fetchAssets())}>
          Coba lagi
        </button>
      </div>
    );
  } else {
    content = (
      <AssetTable
        assets={shown}
        type={tab}
        footer={tab === "stock" ? `${shown.length} saham · Data dari Finnhub` : "5 koin · Data dari CoinGecko"}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1 bg-base-200 border border-base-300 rounded-xl p-1 w-fit">
          <button className={tabClass("stock")} onClick={() => setTab("stock")}>
            Saham <span className="badge badge-sm">{stocks.length}</span>
          </button>
          <button className={tabClass("coin")} onClick={() => setTab("coin")}>
            Koin <span className="badge badge-sm">{coins.length}</span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-sm">
          {connected ? (
            <span className="flex items-center gap-2 border border-primary/40 bg-primary/10 text-primary font-semibold rounded-md px-2.5 py-1">
              <span className="relative flex w-2 h-2">
                <span className="absolute inline-flex w-full h-full rounded-full bg-primary opacity-75 animate-ping" />
                <span className="relative inline-flex w-2 h-2 rounded-full bg-primary" />
              </span>
              LIVE
            </span>
          ) : (
            <span className="flex items-center gap-2 text-muted">
              <span className="w-2 h-2 rounded-full bg-muted" />
              Terputus, mencoba menyambung lagi...
            </span>
          )}
          {connected && seconds !== null && <span className="text-muted">Perubahan harga terakhir {age} lalu</span>}
          {stale && <span className="text-primary">⚠ {stale}</span>}
        </div>
      </div>

      {tab === "stock" && market && !market.usStockOpen && (
        <div className="flex gap-3 items-start border-l-4 border-primary bg-base-200 rounded-lg p-4 text-sm">
          <span className="text-primary font-bold">!</span>
          <p>
            Pasar saham AS tutup (buka {marketHours(market.opensAt)} WIB). Harga yang tampil adalah harga penutupan
            terakhir.
          </p>
        </div>
      )}
      {tab === "coin" && (
        <p className="border-l-4 border-up bg-up/10 rounded-lg p-4 text-sm">
          Kripto diperdagangkan 24 jam. Harga dicek tiap 30 detik dan berubah saat sumber data memperbarui (biasanya 1–2 menit).
        </p>
      )}

      {tab === "stock" && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button className={pillClass("")} onClick={() => setSector("")}>
            Semua sektor
          </button>
          {Object.keys(sectorNames).map((el) => (
            <button key={el} className={pillClass(el)} onClick={() => setSector(el)}>
              {sectorNames[el]}
            </button>
          ))}
        </div>
      )}

      {content}
    </div>
  );
}

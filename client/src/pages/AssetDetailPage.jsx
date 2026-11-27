import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import http from "../helpers/http";
import socket from "../helpers/socket";
import { errorMessage, sectorNames } from "../helpers/alert";
import { formatNumber, formatMarketCap, colorOf } from "../helpers/format";
import { StarButton } from "../components/AssetTable";

// "2 jam yang lalu" for the news list.
function timeAgo(iso) {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  const format = new Intl.RelativeTimeFormat("id", { numeric: "auto" });
  if (Math.abs(minutes) < 60) return format.format(minutes, "minute");
  if (Math.abs(minutes) < 24 * 60) return format.format(Math.round(minutes / 60), "hour");
  return format.format(Math.round(minutes / (24 * 60)), "day");
}

function Stat({ label, value, className = "" }) {
  return (
    <div className="bg-base-200 border border-base-300 rounded-xl p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={`text-xl sm:text-2xl font-semibold tabular-nums mt-1 ${className}`}>{value}</p>
    </div>
  );
}

export default function AssetDetailPage() {
  const { symbol } = useParams();
  const [asset, setAsset] = useState(null);
  const [error, setError] = useState(null);
  const [insight, setInsight] = useState(null);

  useEffect(() => {
    // Detail data lives only on this page, so it is kept in local state (no extra Redux slice).
    http
      .get(`/assets/${symbol}`)
      .then(({ data }) => setAsset(data))
      .catch((err) => setError({ symbol, message: err.response?.status === 404 ? "notFound" : errorMessage(err) }));

    // Live price from the same "prices" event as the Markets page.
    function onPrices(items) {
      const item = items.find((el) => el.symbol === symbol.toUpperCase());
      if (!item) return;
      setAsset((old) => {
        if (!old) return old;
        // Flash only when there was a price before and it changed (same rule as the Markets page).
        let flash = null;
        if (old.quote.price != null && item.price !== old.quote.price) flash = item.price > old.quote.price ? "up" : "down";
        const quote =
          old.type === "coin"
            ? { ...old.quote, price: item.price, change24h: item.change, changePercent24h: item.changePercent, updatedAt: item.updatedAt }
            : { ...old.quote, price: item.price, change: item.change, changePercent: item.changePercent, updatedAt: item.updatedAt };
        return { ...old, quote, flash };
      });
    }
    socket.on("prices", onPrices);
    socket.connect();

    return () => {
      socket.off("prices", onPrices);
      socket.disconnect();
    };
  }, [symbol]);

  // The AI summary comes in its own request, so the page does not wait for Gemini. Once per page open.
  useEffect(() => {
    http
      .get(`/assets/${symbol}/insight`)
      .then(({ data }) => setInsight({ symbol, data }))
      .catch(() => setInsight({ symbol, failed: true }));
  }, [symbol]);

  const back = (
    <Link to="/markets" className="text-sm text-muted hover:text-base-content">
      ← Kembali ke Pasar
    </Link>
  );

  // Data of another symbol (after navigating) counts as still loading.
  const message = error && error.symbol === symbol ? error.message : null;
  if (message === "notFound") {
    return (
      <div className="bg-base-200 border border-base-300 rounded-xl p-10 text-center">
        <p className="text-xl font-semibold">Aset tidak ditemukan</p>
        <p className="text-muted mt-1">Tidak ada aset dengan simbol "{symbol}".</p>
        <Link to="/markets" className="btn btn-primary btn-sm mt-5">
          Kembali ke Pasar
        </Link>
      </div>
    );
  }
  if (message) {
    return (
      <div role="alert" className="bg-base-200 border border-base-300 rounded-xl p-10 text-center">
        <p className="text-xl font-semibold">Detail aset gagal dimuat</p>
        <p className="text-muted mt-1">{message}</p>
        <Link to="/markets" className="btn btn-primary btn-sm mt-5">
          Kembali ke Pasar
        </Link>
      </div>
    );
  }
  if (!asset || asset.symbol !== symbol.toUpperCase()) {
    return (
      <div className="space-y-4" aria-label="Memuat">
        <div className="skeleton h-32 w-full rounded-xl bg-base-200" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="skeleton h-20 rounded-xl bg-base-200" />
          ))}
        </div>
        <div className="skeleton h-64 w-full rounded-xl bg-base-200" />
      </div>
    );
  }

  const { quote, profile, news } = asset;
  // A summary of another symbol (after navigating) counts as still loading.
  const summary = insight && insight.symbol === symbol ? insight : null;
  const isCoin = asset.type === "coin";
  const percent = isCoin ? quote.changePercent24h : quote.changePercent;

  return (
    <div className="space-y-5">
      {back}

      <section className="bg-base-200 border border-base-300 rounded-xl p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          {asset.logoUrl ? (
            <img src={asset.logoUrl} alt="" className="w-14 h-14 rounded-xl bg-white object-contain shrink-0" />
          ) : (
            <span className="w-14 h-14 rounded-xl bg-base-300 grid place-items-center text-xl font-bold shrink-0">{asset.symbol[0]}</span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold">{asset.name}</h1>
              <span className="badge badge-sm border-primary/50 text-primary bg-primary/10">{asset.symbol}</span>
              <span className="badge badge-sm bg-base-300 border-0">{isCoin ? "Kripto" : sectorNames[asset.sector] || asset.sector}</span>
            </div>
            <p className="text-sm text-muted mt-1 truncate">
              {isCoin
                ? "Diperdagangkan 24 jam"
                : profile && (
                    <>
                      {profile.exchange} · {profile.country} ·{" "}
                      <a href={profile.website} target="_blank" rel="noopener noreferrer" className="hover:text-primary">
                        {profile.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                      </a>
                    </>
                  )}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:items-end gap-3">
          <div key={quote.price} className={`sm:text-right rounded-lg px-2 ${asset.flash ? `flash-${asset.flash}` : ""}`}>
            <p className="text-3xl sm:text-4xl font-bold tabular-nums">
              {formatNumber(quote.price)} <span className="text-sm font-normal text-muted">USD</span>
            </p>
            <p className={`tabular-nums mt-1 ${colorOf(percent)}`}>
              {isCoin
                ? `${percent == null ? "—" : formatNumber(percent, true, true) + "%"} (24 jam)`
                : `${formatNumber(quote.change, true)} (${percent == null ? "—" : formatNumber(percent, true, true) + "%"})`}
            </p>
          </div>
          <StarButton assetId={asset.id} withLabel />
        </div>
      </section>

      {isCoin ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Stat
            label="Perubahan 24 jam"
            value={`${formatNumber(quote.change24h, true)} (${percent == null ? "—" : formatNumber(percent, true, true) + "%"})`}
            className={colorOf(percent)}
          />
          <Stat label="Kapitalisasi pasar" value={formatMarketCap(quote.marketCap)} />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <Stat label="Open" value={formatNumber(quote.open)} />
          <Stat label="High" value={formatNumber(quote.high)} />
          <Stat label="Low" value={formatNumber(quote.low)} />
          <Stat label="Prev close" value={formatNumber(quote.previousClose)} />
          <Stat label="Kapitalisasi pasar" value={formatMarketCap(profile?.marketCap)} />
        </div>
      )}

      <section className="bg-base-200 border border-base-300 rounded-xl p-5 sm:p-7">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <span className="text-primary">✦</span> Ringkasan AI
        </h2>
        {!summary && (
          <div className="space-y-2 mt-4" aria-label="Memuat ringkasan">
            {["w-full", "w-full", "w-11/12", "w-2/3"].map((width, i) => (
              <div key={i} className={`skeleton h-4 ${width} bg-base-300`} />
            ))}
          </div>
        )}
        {summary?.failed && <p className="text-muted mt-3">Ringkasan AI belum tersedia. Coba lagi nanti.</p>}
        {summary?.data && (
          <>
            <p className="mt-3 leading-relaxed">{summary.data.summary}</p>
            <p className="text-sm text-muted mt-4 pt-4 border-t border-base-300">
              Dibuat oleh Gemini · {summary.data.cached ? `disimpan ${timeAgo(summary.data.generatedAt)}` : "baru saja"} ·
              Bukan saran keuangan.
            </p>
          </>
        )}
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2 className="text-xl font-bold">{isCoin ? "Berita kripto terbaru" : "Berita terbaru"}</h2>
          <p className="text-sm text-muted">Dari Finnhub, dalam bahasa aslinya.</p>
        </div>
        {news.length === 0 ? (
          <p className="bg-base-200 border border-base-300 rounded-xl p-5 text-muted">Belum ada berita untuk saat ini.</p>
        ) : (
          <div className="space-y-2">
            {news.map((el) => (
              <a
                key={el.url}
                href={el.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block bg-base-200 border border-base-300 rounded-xl p-4 hover:border-primary/50"
              >
                <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                  {el.source} <span className="text-muted font-normal normal-case tracking-normal">· {timeAgo(el.publishedAt)}</span>
                </p>
                <p className="font-semibold mt-1">{el.headline}</p>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

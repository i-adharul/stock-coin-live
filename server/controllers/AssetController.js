const { Asset } = require("../models");
const { getCache, setCache } = require("../helpers/cache");
const { isMarketOpen, nextOpen } = require("../helpers/market");
const { getProfile, getCompanyNews, getCryptoNews } = require("../helpers/finnhub");
const { generateText } = require("../helpers/gemini");

const PROFILE_TTL = 24 * 60 * 60; // a company profile hardly changes
const NEWS_TTL = 30 * 60; // fresh enough, and at most 2 Finnhub calls per hour per asset
const INSIGHT_TTL = 6 * 60 * 60; // Gemini at most once per asset per 6 hours (PRD section 8)

// Prices come only from Redis (written by the poller). If Redis is down the page still loads, without them.
async function cachedValue(key) {
  try {
    return await getCache(key);
  } catch (err) {
    return null;
  }
}

// Profile and news: read Redis first and call Finnhub only on a miss (quota). If Finnhub fails and
// nothing is cached, the page still loads without this part (VX-05).
async function cachedOrFetch(key, ttl, fetchData) {
  const cached = await cachedValue(key);
  if (cached) return cached;
  try {
    const data = await fetchData();
    await setCache(key, data, ttl);
    return data;
  } catch (err) {
    return null;
  }
}

// Company news needs a date range: the last 7 days.
function lastWeek() {
  const day = (date) => date.toISOString().slice(0, 10);
  return [day(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)), day(new Date())];
}

// One shared key for the crypto news: it is the same for the 5 coins.
function newsOf(asset) {
  if (asset.type === "coin") return cachedOrFetch("news:crypto", NEWS_TTL, () => getCryptoNews());
  const [from, to] = lastWeek();
  return cachedOrFetch(`news:${asset.symbol}`, NEWS_TTL, () => getCompanyNews(asset.symbol, from, to));
}

// The prompt uses only data the app already has (cached price and news), in Indonesian.
function insightPrompt(asset, price, news) {
  const kind = asset.type === "coin" ? "aset kripto" : `saham sektor ${asset.sector}`;
  const lines = [
    "Tulis ringkasan dalam bahasa Indonesia, 3 sampai 5 kalimat, teks biasa tanpa markdown, untuk investor pemula.",
    "Jelaskan apa aset ini, pergerakan harganya, dan tema berita terbarunya.",
    "Jangan menyarankan membeli atau menjual, dan jangan menambah angka yang tidak ada di data.",
    "",
    `Aset: ${asset.name} (${asset.symbol}), ${kind}`,
  ];
  if (price) lines.push(`Harga terakhir: ${price.price} USD, perubahan ${Number(price.changePercent).toFixed(2)}%`);
  lines.push("Judul berita terbaru:");
  (news || []).forEach((el) => lines.push(`- ${el.headline}`));
  return lines.join("\n");
}

class AssetController {
  static async getAssets(req, res, next) {
    try {
      const { type, sector } = req.query;

      const where = {};
      if (type) where.type = type;
      if (sector) where.sector = sector;

      const assets = await Asset.findAll({ where, order: [["id", "ASC"]] });

      const data = await Promise.all(
        assets.map(async (asset) => {
          const price = await cachedValue(`price:${asset.symbol}`);
          return {
            id: asset.id,
            symbol: asset.symbol,
            name: asset.name,
            type: asset.type,
            sector: asset.sector,
            logoUrl: asset.logoUrl,
            price: price ? price.price : null,
            change: price ? price.change : null,
            changePercent: price ? price.changePercent : null,
            updatedAt: price ? price.updatedAt : null,
            // Only the coin prices (CoinGecko) carry a market cap; stocks get null.
            marketCap: price && price.marketCap != null ? price.marketCap : null,
          };
        })
      );

      res.status(200).json({
        market: { usStockOpen: isMarketOpen(), opensAt: nextOpen().toISOString() },
        assets: data,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getAsset(req, res, next) {
    try {
      const symbol = req.params.symbol.toUpperCase();
      const asset = await Asset.findOne({ where: { symbol } });
      if (!asset) throw { name: "NotFound", message: "Asset not found" };

      const price = (await cachedValue(`price:${symbol}`)) || {};
      const data = { id: asset.id, symbol: asset.symbol, name: asset.name, type: asset.type };

      if (asset.type === "stock") {
        data.sector = asset.sector;
        data.logoUrl = asset.logoUrl;
        data.quote = {
          price: price.price ?? null,
          change: price.change ?? null,
          changePercent: price.changePercent ?? null,
          high: price.high ?? null,
          low: price.low ?? null,
          open: price.open ?? null,
          previousClose: price.previousClose ?? null,
          updatedAt: price.updatedAt ?? null,
        };
        data.profile = await cachedOrFetch(`profile:${symbol}`, PROFILE_TTL, () => getProfile(symbol));
      } else {
        data.logoUrl = asset.logoUrl;
        data.quote = {
          price: price.price ?? null,
          change24h: price.change ?? null,
          changePercent24h: price.changePercent ?? null,
          marketCap: price.marketCap ?? null,
          updatedAt: price.updatedAt ?? null,
        };
      }
      data.news = (await newsOf(asset)) || [];

      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }

  static async getInsight(req, res, next) {
    try {
      const symbol = req.params.symbol.toUpperCase();
      const asset = await Asset.findOne({ where: { symbol } });
      if (!asset) throw { name: "NotFound", message: "Asset not found" };

      const key = `insight:${symbol}`;
      let cached;
      try {
        cached = await getCache(key);
      } catch (err) {
        // Without Redis every visit would call Gemini again; refuse instead of using up the daily quota.
        throw { name: "ServiceUnavailable", message: "AI summary is not available right now" };
      }
      if (cached) return res.status(200).json({ symbol, ...cached, cached: true });

      const price = await cachedValue(`price:${symbol}`);
      const news = await newsOf(asset);

      let summary;
      try {
        summary = await generateText(insightPrompt(asset, price, news));
      } catch (err) {
        throw { name: "ServiceUnavailable", message: "AI summary is not available right now" };
      }

      const insight = { summary, generatedAt: new Date().toISOString() };
      try {
        await setCache(key, insight, INSIGHT_TTL);
      } catch (err) {
        // Redis down: the summary is still shown, it is just not saved.
      }

      res.status(200).json({ symbol, ...insight, cached: false });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AssetController;

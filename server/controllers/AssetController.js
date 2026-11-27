const { Asset } = require("../models");
const { getCache } = require("../helpers/cache");
const { isMarketOpen, nextOpen } = require("../helpers/market");

// Prices come only from Redis (written by the poller). If Redis is down the list still loads, without prices.
async function cachedPrice(symbol) {
  try {
    return await getCache(`price:${symbol}`);
  } catch (err) {
    return null;
  }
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
          const price = await cachedPrice(asset.symbol);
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
}

module.exports = AssetController;

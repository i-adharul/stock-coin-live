const { Watchlist, Asset } = require("../models");
const { getCache } = require("../helpers/cache");

// Ids come from the client; anything that is not a whole number cannot match a row.
function toId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

class WatchlistController {
  static async getWatchlist(req, res, next) {
    try {
      const items = await Watchlist.findAll({
        where: { UserId: req.loginInfo.id },
        include: Asset,
        order: [["id", "ASC"]],
      });

      const data = await Promise.all(
        items.map(async (el) => {
          let price = null;
          try {
            price = await getCache(`price:${el.Asset.symbol}`);
          } catch (err) {
            // Redis is down: the watchlist still loads, without prices.
          }
          return {
            id: el.id,
            AssetId: el.AssetId,
            Asset: {
              symbol: el.Asset.symbol,
              name: el.Asset.name,
              type: el.Asset.type,
              price: price ? price.price : null,
              changePercent: price ? price.changePercent : null,
            },
          };
        })
      );

      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }

  static async addToWatchlist(req, res, next) {
    try {
      const { assetId } = req.body || {};
      if (assetId === undefined || assetId === null || assetId === "") {
        throw { name: "BadRequest", message: "assetId is required" };
      }

      const id = toId(assetId);
      const asset = id ? await Asset.findByPk(id) : null;
      if (!asset) throw { name: "NotFound", message: "Asset not found" };

      const exists = await Watchlist.findOne({ where: { UserId: req.loginInfo.id, AssetId: asset.id } });
      if (exists) throw { name: "BadRequest", message: "Asset is already in your watchlist" };

      const item = await Watchlist.create({ UserId: req.loginInfo.id, AssetId: asset.id });

      res.status(201).json({ id: item.id, UserId: item.UserId, AssetId: item.AssetId });
    } catch (err) {
      next(err);
    }
  }

  static async removeFromWatchlist(req, res, next) {
    try {
      const id = toId(req.params.assetId);
      const item = id ? await Watchlist.findOne({ where: { UserId: req.loginInfo.id, AssetId: id } }) : null;
      if (!item) throw { name: "NotFound", message: "Asset is not in your watchlist" };

      await item.destroy();

      res.status(200).json({ message: "Asset removed from your watchlist" });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = WatchlistController;

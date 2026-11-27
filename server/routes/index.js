const express = require("express");
const { sequelize } = require("../models");
const redis = require("../config/redis");
const UserController = require("../controllers/UserController");
const AssetController = require("../controllers/AssetController");
const WatchlistController = require("../controllers/WatchlistController");
const authentication = require("../middlewares/authentication");
const router = express.Router();

router.get("/health", async (req, res) => {
  let database = "ok";
  let cache = "ok";

  try {
    await sequelize.authenticate();
  } catch (err) {
    database = "error";
  }

  try {
    await redis.ping();
  } catch (err) {
    cache = "error";
  }

  if (database === "ok" && cache === "ok") {
    res.status(200).json({ status: "ok", database, redis: cache });
  } else {
    res.status(503).json({ status: "error", database, redis: cache });
  }
});

router.post("/register", UserController.register);
router.post("/login", UserController.login);
router.post("/demo-login", UserController.demoLogin);

router.use(authentication);

router.get("/assets", AssetController.getAssets);
router.get("/assets/:symbol", AssetController.getAsset);
router.get("/assets/:symbol/insight", AssetController.getInsight);

router.get("/watchlist", WatchlistController.getWatchlist);
router.post("/watchlist", WatchlistController.addToWatchlist);
router.delete("/watchlist/:assetId", WatchlistController.removeFromWatchlist);

module.exports = router;

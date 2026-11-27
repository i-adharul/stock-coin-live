const express = require("express");
const { sequelize } = require("../models");
const router = express.Router();

router.get("/health", async (req, res) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({ status: "ok", database: "ok" });
  } catch (err) {
    res.status(503).json({ status: "error", database: "error" });
  }
});

module.exports = router;

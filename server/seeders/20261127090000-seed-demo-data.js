"use strict";
const { hashPassword } = require("../helpers/bcrypt");
const assets = require("../../data/assets.json");

const now = new Date();

const users = [{ email: "demo@mail.com", password: hashPassword("demo123"), createdAt: now, updatedAt: now }];

const assetRows = assets.map((el) => ({ ...el, createdAt: now, updatedAt: now }));

// VX-01: the demo user starts with 2 stocks and 2 coins.
const watchlistSymbols = ["AAPL", "NVDA", "BTC", "ETH"];
const watchlistRows = watchlistSymbols.map((symbol) => ({
  UserId: 1,
  AssetId: assets.findIndex((el) => el.symbol === symbol) + 1,
  createdAt: now,
  updatedAt: now,
}));

const options = { truncate: true, cascade: true, restartIdentity: true };

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Start from empty tables with ids reset, so the demo user is id 1 and assets are 1..25.
    await queryInterface.bulkDelete("Users", null, options);
    await queryInterface.bulkDelete("Assets", null, options);

    await queryInterface.bulkInsert("Users", users);
    await queryInterface.bulkInsert("Assets", assetRows);
    await queryInterface.bulkInsert("Watchlists", watchlistRows);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("Watchlists", null, options);
    await queryInterface.bulkDelete("Assets", null, options);
    await queryInterface.bulkDelete("Users", null, options);
  },
};

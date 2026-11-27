const { Sequelize } = require("sequelize");
const { User, Asset, Watchlist, sequelize } = require("../models");
const { comparePassword } = require("../helpers/bcrypt");
const seeder = require("../seeders/20261127090000-seed-demo-data");
const { queryInterface } = sequelize;

afterAll(async () => {
  await seeder.down(queryInterface, Sequelize);
  await sequelize.close();
});

// The daily demo reset (E6-02) runs this seeder on a database that visitors have changed.
describe("demo data seeder", () => {
  test("restores the demo data, and gives the same result when run twice", async () => {
    // What a visitor might leave behind.
    await User.create({ email: "pengunjung@mail.com", password: "12345" });

    for (let run = 1; run <= 2; run++) {
      await seeder.up(queryInterface, Sequelize);

      const users = await User.findAll();
      expect(users.map((el) => [el.id, el.email])).toEqual([[1, "demo@mail.com"]]);
      expect(comparePassword("demo123", users[0].password)).toBe(true);

      expect(await Asset.count({ where: { type: "stock" } })).toBe(20);
      const coins = await Asset.findAll({ where: { type: "coin" }, order: [["id", "ASC"]] });
      expect(coins.map((el) => [el.id, el.symbol, el.coingeckoId])).toEqual([
        [21, "BTC", "bitcoin"],
        [22, "ETH", "ethereum"],
        [23, "SOL", "solana"],
        [24, "BNB", "binancecoin"],
        [25, "XRP", "ripple"],
      ]);
      expect(await Asset.count({ where: { type: "stock", sector: null } })).toBe(0);

      const watchlist = await Watchlist.findAll({ include: Asset, order: [["id", "ASC"]] });
      expect(watchlist.map((el) => [el.UserId, el.Asset.symbol])).toEqual([
        [1, "AAPL"],
        [1, "NVDA"],
        [1, "BTC"],
        [1, "ETH"],
      ]);
    }
  });
});

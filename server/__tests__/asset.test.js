const app = require("../app");
const request = require("supertest");
const { Sequelize } = require("sequelize");
const { sequelize } = require("../models");
const redis = require("../config/redis");
const { setCache } = require("../helpers/cache");
const { signToken } = require("../helpers/jwt");
const seeder = require("../seeders/20261127090000-seed-demo-data");
const { queryInterface } = sequelize;

let token;

const aapl = {
  price: 355.58,
  change: 1.51,
  changePercent: 0.4265,
  high: 356.75,
  low: 345.13,
  open: 353.475,
  previousClose: 354.07,
  updatedAt: "2026-11-25T21:00:00.000Z",
};
const btc = { price: 61724, change: 896.1, changePercent: 1.47, marketCap: 1241751394300, updatedAt: "2026-11-27T09:09:13.000Z" };

// Only Date is faked: the database, Redis, and Supertest keep their real timers.
function setNow(iso) {
  jest.useFakeTimers({
    now: new Date(iso),
    doNotFake: ["hrtime", "nextTick", "performance", "queueMicrotask", "requestAnimationFrame", "cancelAnimationFrame", "requestIdleCallback", "cancelIdleCallback", "setImmediate", "clearImmediate", "setInterval", "clearInterval", "setTimeout", "clearTimeout"],
  });
}

beforeAll(async () => {
  await seeder.up(queryInterface, Sequelize);
  token = signToken({ id: 1, email: "demo@mail.com" });
  if (!redis.isReady) await new Promise((resolve) => redis.once("ready", resolve));
  await redis.flushDb();
  await setCache("price:AAPL", aapl, 60);
  await setCache("price:BTC", btc, 60);
});

afterEach(() => {
  jest.useRealTimers();
});

afterAll(async () => {
  await seeder.down(queryInterface, Sequelize);
  await redis.flushDb();
  await sequelize.close();
  await redis.close();
});

describe("GET /assets", () => {
  test("401 - without a token", async () => {
    const { status, body } = await request(app).get("/assets");

    expect(status).toBe(401);
    expect(body).toEqual({ message: "Invalid token" });
  });

  test("200 - all 25 assets in id order, prices from the cache", async () => {
    const { status, body } = await request(app).get("/assets").set("Authorization", `Bearer ${token}`);

    expect(status).toBe(200);
    expect(body.assets).toHaveLength(25);
    expect(body.assets.map((el) => el.id)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    expect(body.assets[0]).toEqual({
      id: 1,
      symbol: "AAPL",
      name: "Apple Inc.",
      type: "stock",
      sector: "Technology",
      logoUrl: "https://static2.finnhub.io/file/publicdatany/finnhubimage/stock_logo/AAPL.png",
      price: 355.58,
      change: 1.51,
      changePercent: 0.4265,
      updatedAt: "2026-11-25T21:00:00.000Z",
      marketCap: null,
    });
    expect(body.assets[20]).toMatchObject({ id: 21, symbol: "BTC", type: "coin", sector: null, price: 61724, change: 896.1 });
  });

  test("200 - coins carry the market cap from the price cache, stocks have null", async () => {
    const { body } = await request(app).get("/assets?type=coin").set("Authorization", `Bearer ${token}`);

    expect(body.assets[0]).toMatchObject({ symbol: "BTC", marketCap: 1241751394300 });
    expect(body.assets[1]).toMatchObject({ symbol: "ETH", price: null, marketCap: null });
  });

  test("200 - price fields are null when nothing is cached yet", async () => {
    const { body } = await request(app).get("/assets").set("Authorization", `Bearer ${token}`);

    const msft = body.assets.find((el) => el.symbol === "MSFT");
    expect(msft).toMatchObject({ price: null, change: null, changePercent: null, updatedAt: null, marketCap: null });
  });

  test("200 - ?type=stock and ?type=coin", async () => {
    const stocks = await request(app).get("/assets?type=stock").set("Authorization", `Bearer ${token}`);
    const coins = await request(app).get("/assets?type=coin").set("Authorization", `Bearer ${token}`);

    expect(stocks.body.assets).toHaveLength(20);
    expect(stocks.body.assets.every((el) => el.type === "stock")).toBe(true);
    expect(coins.body.assets.map((el) => el.symbol)).toEqual(["BTC", "ETH", "SOL", "BNB", "XRP"]);
  });

  test("200 - ?sector=Technology", async () => {
    const { body } = await request(app).get("/assets?sector=Technology").set("Authorization", `Bearer ${token}`);

    expect(body.assets.map((el) => el.symbol)).toEqual(["AAPL", "MSFT", "NVDA", "AVGO", "AMD"]);
  });

  test("200 - an unknown type or sector gives an empty list", async () => {
    const type = await request(app).get("/assets?type=metal").set("Authorization", `Bearer ${token}`);
    const sector = await request(app).get("/assets?sector=Space").set("Authorization", `Bearer ${token}`);

    expect(type.status).toBe(200);
    expect(type.body.assets).toEqual([]);
    expect(sector.body.assets).toEqual([]);
  });

  test("200 - market closed on Friday evening: opens Monday 09:30 New York", async () => {
    setNow("2026-11-27T22:00:00Z");
    const { body } = await request(app).get("/assets").set("Authorization", `Bearer ${token}`);

    expect(body.market).toEqual({ usStockOpen: false, opensAt: "2026-11-30T14:30:00.000Z" });
  });

  test("200 - market open on a weekday: opensAt is the next morning", async () => {
    setNow("2026-11-25T15:00:00Z");
    const { body } = await request(app).get("/assets").set("Authorization", `Bearer ${token}`);

    expect(body.market).toEqual({ usStockOpen: true, opensAt: "2026-11-26T14:30:00.000Z" });
  });

  test("200 - Redis down: the list still loads, without prices", async () => {
    jest.spyOn(redis, "get").mockRejectedValue(new Error("The client is offline"));
    const { status, body } = await request(app).get("/assets").set("Authorization", `Bearer ${token}`);
    redis.get.mockRestore();

    expect(status).toBe(200);
    expect(body.assets).toHaveLength(25);
    expect(body.assets[0].price).toBeNull();
  });
});

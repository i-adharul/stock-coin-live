const app = require("../app");
const request = require("supertest");
const { Sequelize } = require("sequelize");
const { sequelize, User, Watchlist } = require("../models");
const redis = require("../config/redis");
const { getCache } = require("../helpers/cache");
const { signToken } = require("../helpers/jwt");
const seeder = require("../seeders/20261127090000-seed-demo-data");
const { queryInterface } = sequelize;

jest.mock("../helpers/cache", () => ({ getCache: jest.fn(), setCache: jest.fn() }));

const prices = {
  "price:AAPL": { price: 355.58, change: 1.51, changePercent: 0.4265 },
  "price:BTC": { price: 61724, change: 896.1, changePercent: 1.47, marketCap: 1 },
};
let demoToken, otherToken, otherItem;

beforeAll(async () => {
  // Demo user (id 1) with AAPL, NVDA, BTC, ETH in the watchlist.
  await seeder.up(queryInterface, Sequelize);
  demoToken = signToken({ id: 1, email: "demo@mail.com" });
  const other = await User.create({ email: "other@mail.com", password: "other123" });
  otherToken = signToken({ id: other.id, email: other.email });
  otherItem = await Watchlist.create({ UserId: other.id, AssetId: 2 }); // MSFT
});

beforeEach(() => {
  getCache.mockReset();
  getCache.mockImplementation(async (key) => prices[key] ?? null);
});

afterAll(async () => {
  await seeder.down(queryInterface, Sequelize);
  await sequelize.close();
  await redis.close();
});

const auth = (req, token = demoToken) => req.set("Authorization", `Bearer ${token}`);

describe("401 without a token", () => {
  test.each([
    ["get", "/watchlist"],
    ["post", "/watchlist"],
    ["delete", "/watchlist/1"],
  ])("%s %s", async (method, url) => {
    const { status, body } = await request(app)[method](url);

    expect(status).toBe(401);
    expect(body).toEqual({ message: "Invalid token" });
  });
});

describe("GET /watchlist", () => {
  test("200 - only my items, in the api_doc shape, prices from the cache", async () => {
    const { status, body } = await auth(request(app).get("/watchlist"));

    expect(status).toBe(200);
    expect(body.map((el) => el.Asset.symbol)).toEqual(["AAPL", "NVDA", "BTC", "ETH"]);
    expect(body[0]).toEqual({
      id: 1,
      AssetId: 1,
      Asset: { symbol: "AAPL", name: "Apple Inc.", type: "stock", price: 355.58, changePercent: 0.4265 },
    });
    expect(body[2].Asset).toEqual({ symbol: "BTC", name: "Bitcoin", type: "coin", price: 61724, changePercent: 1.47 });
    expect(body[1].Asset).toMatchObject({ symbol: "NVDA", price: null, changePercent: null });
  });

  test("200 - Redis down: the list still loads, without prices", async () => {
    getCache.mockRejectedValue(new Error("The client is offline"));

    const { status, body } = await auth(request(app).get("/watchlist"));

    expect(status).toBe(200);
    expect(body).toHaveLength(4);
    expect(body[0].Asset.price).toBeNull();
  });
});

describe("POST /watchlist", () => {
  test("201 - adds an asset", async () => {
    const { status, body } = await auth(request(app).post("/watchlist").send({ assetId: 25 }));

    expect(status).toBe(201);
    expect(body).toEqual({ id: expect.any(Number), UserId: 1, AssetId: 25 });
  });

  test("400 - assetId is required (no body)", async () => {
    const { status, body } = await auth(request(app).post("/watchlist"));

    expect(status).toBe(400);
    expect(body).toEqual({ message: "assetId is required" });
  });

  test("400 - asset is already in the watchlist", async () => {
    const { status, body } = await auth(request(app).post("/watchlist").send({ assetId: 1 }));

    expect(status).toBe(400);
    expect(body).toEqual({ message: "Asset is already in your watchlist" });
  });

  test("404 - unknown asset, also for an id that is not a number", async () => {
    const unknown = await auth(request(app).post("/watchlist").send({ assetId: 999 }));
    const text = await auth(request(app).post("/watchlist").send({ assetId: "abc" }));

    expect(unknown.status).toBe(404);
    expect(unknown.body).toEqual({ message: "Asset not found" });
    expect(text.status).toBe(404);
    expect(text.body).toEqual({ message: "Asset not found" });
  });

  test("201 - another user can add an asset that is in my watchlist", async () => {
    const { status, body } = await auth(request(app).post("/watchlist").send({ assetId: 1 }), otherToken);

    expect(status).toBe(201);
    expect(body).toMatchObject({ AssetId: 1 });
  });
});

describe("DELETE /watchlist/:assetId", () => {
  test("200 - removes my item", async () => {
    const { status, body } = await auth(request(app).delete("/watchlist/25"));

    expect(status).toBe(200);
    expect(body).toEqual({ message: "Asset removed from your watchlist" });
    expect(await Watchlist.count({ where: { UserId: 1, AssetId: 25 } })).toBe(0);
  });

  test("404 - not in my watchlist (also a non-number id)", async () => {
    const missing = await auth(request(app).delete("/watchlist/25"));
    const text = await auth(request(app).delete("/watchlist/abc"));

    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ message: "Asset is not in your watchlist" });
    expect(text.status).toBe(404);
  });

  test("404 - another user's item cannot be removed", async () => {
    const { status, body } = await auth(request(app).delete(`/watchlist/${otherItem.AssetId}`));

    expect(status).toBe(404);
    expect(body).toEqual({ message: "Asset is not in your watchlist" });
    expect(await Watchlist.findByPk(otherItem.id)).not.toBeNull();
  });
});

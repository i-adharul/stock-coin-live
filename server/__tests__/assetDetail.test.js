const app = require("../app");
const request = require("supertest");
const { Sequelize } = require("sequelize");
const { sequelize } = require("../models");
const redis = require("../config/redis");
const { getCache, setCache } = require("../helpers/cache");
const { getProfile, getCompanyNews, getCryptoNews } = require("../helpers/finnhub");
const { signToken } = require("../helpers/jwt");
const seeder = require("../seeders/20261127090000-seed-demo-data");
const { queryInterface } = sequelize;

// The cache is a plain object here, so a test can see what was read and written.
let store = {};
jest.mock("../helpers/cache", () => ({ getCache: jest.fn(), setCache: jest.fn() }));
jest.mock("../helpers/finnhub", () => ({ getProfile: jest.fn(), getCompanyNews: jest.fn(), getCryptoNews: jest.fn() }));

const aaplPrice = {
  price: 355.58,
  change: 1.51,
  changePercent: 0.4265,
  high: 356.75,
  low: 345.13,
  open: 353.475,
  previousClose: 354.07,
  updatedAt: "2026-11-25T21:00:00.000Z",
};
const btcPrice = { price: 61724, change: 896.1, changePercent: 1.47, marketCap: 1241751394300, updatedAt: "2026-11-27T09:09:13.000Z" };
const profile = { country: "US", exchange: "NASDAQ NMS - GLOBAL MARKET", marketCap: 5167352952639, website: "https://www.apple.com/" };
const news = [{ headline: "Apple news", source: "Reuters", url: "https://example.com/1", publishedAt: "2026-11-27T03:19:05.000Z" }];
const cryptoNews = [{ headline: "Crypto news", source: "Cointelegraph", url: "https://example.com/2", publishedAt: "2026-11-27T08:04:39.000Z" }];

let token;

beforeAll(async () => {
  await seeder.up(queryInterface, Sequelize);
  token = signToken({ id: 1, email: "demo@mail.com" });
});

beforeEach(() => {
  jest.clearAllMocks();
  store = { "price:AAPL": aaplPrice, "price:BTC": btcPrice };
  getCache.mockImplementation(async (key) => store[key] ?? null);
  setCache.mockImplementation(async (key, value) => {
    store[key] = value;
  });
  getProfile.mockResolvedValue(profile);
  getCompanyNews.mockResolvedValue(news);
  getCryptoNews.mockResolvedValue(cryptoNews);
});

afterAll(async () => {
  await seeder.down(queryInterface, Sequelize);
  await sequelize.close();
  await redis.close();
});

const get = (symbol) => request(app).get(`/assets/${symbol}`).set("Authorization", `Bearer ${token}`);

describe("GET /assets/:symbol", () => {
  test("401 - without a token", async () => {
    const { status, body } = await request(app).get("/assets/AAPL");

    expect(status).toBe(401);
    expect(body).toEqual({ message: "Invalid token" });
  });

  test("404 - unknown symbol", async () => {
    const { status, body } = await get("GOLD");

    expect(status).toBe(404);
    expect(body).toEqual({ message: "Asset not found" });
  });

  test("200 - stock in the api_doc shape (lower-case symbol works too)", async () => {
    const { status, body } = await get("aapl");

    expect(status).toBe(200);
    expect(body).toEqual({
      id: 1,
      symbol: "AAPL",
      name: "Apple Inc.",
      type: "stock",
      sector: "Technology",
      logoUrl: "https://static2.finnhub.io/file/publicdatany/finnhubimage/stock_logo/AAPL.png",
      quote: aaplPrice,
      profile,
      news,
    });
  });

  test("200 - coin in the api_doc shape", async () => {
    const { status, body } = await get("BTC");

    expect(status).toBe(200);
    expect(body).toEqual({
      id: 21,
      symbol: "BTC",
      name: "Bitcoin",
      type: "coin",
      logoUrl: "https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png?1696501400",
      quote: { price: 61724, change24h: 896.1, changePercent24h: 1.47, marketCap: 1241751394300, updatedAt: "2026-11-27T09:09:13.000Z" },
      news: cryptoNews,
    });
  });

  test("cache miss: Finnhub is called once and the result is cached with a TTL", async () => {
    await get("AAPL");

    expect(getProfile).toHaveBeenCalledTimes(1);
    expect(getProfile).toHaveBeenCalledWith("AAPL");
    expect(getCompanyNews).toHaveBeenCalledTimes(1);
    expect(getCompanyNews.mock.calls[0][0]).toBe("AAPL");
    expect(getCompanyNews.mock.calls[0][1]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(setCache).toHaveBeenCalledWith("profile:AAPL", profile, 86400);
    expect(setCache).toHaveBeenCalledWith("news:AAPL", news, 1800);
  });

  test("cache hit: Finnhub is not called again", async () => {
    await get("AAPL");
    await get("AAPL");

    expect(getProfile).toHaveBeenCalledTimes(1);
    expect(getCompanyNews).toHaveBeenCalledTimes(1);
  });

  test("all coins share one crypto news key", async () => {
    await get("BTC");
    await get("ETH");

    expect(getCryptoNews).toHaveBeenCalledTimes(1);
    expect(setCache).toHaveBeenCalledWith("news:crypto", cryptoNews, 1800);
  });

  test("200 - no cached price yet: quote fields are null", async () => {
    const { body } = await get("MSFT");

    expect(body.quote).toEqual({
      price: null,
      change: null,
      changePercent: null,
      high: null,
      low: null,
      open: null,
      previousClose: null,
      updatedAt: null,
    });
  });

  test("200 - Finnhub fails and nothing is cached: profile null, news empty", async () => {
    getProfile.mockRejectedValue(new Error("timeout of 8000ms exceeded"));
    getCompanyNews.mockRejectedValue(new Error("timeout of 8000ms exceeded"));
    getCryptoNews.mockRejectedValue(new Error("Request failed with status code 429"));

    const stock = await get("AAPL");
    const coin = await get("BTC");

    expect(stock.status).toBe(200);
    expect(stock.body.profile).toBeNull();
    expect(stock.body.news).toEqual([]);
    expect(stock.body.quote.price).toBe(355.58);
    expect(coin.status).toBe(200);
    expect(coin.body.news).toEqual([]);
  });

  test("200 - Redis down: still answers, without cached parts", async () => {
    getCache.mockRejectedValue(new Error("The client is offline"));
    setCache.mockRejectedValue(new Error("The client is offline"));

    const { status, body } = await get("AAPL");

    expect(status).toBe(200);
    expect(body.quote.price).toBeNull();
  });
});

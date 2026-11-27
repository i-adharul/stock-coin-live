const app = require("../app");
const request = require("supertest");
const { Sequelize } = require("sequelize");
const { sequelize } = require("../models");
const redis = require("../config/redis");
const { getCache, setCache } = require("../helpers/cache");
const { getCompanyNews, getCryptoNews } = require("../helpers/finnhub");
const { generateText } = require("../helpers/gemini");
const { signToken } = require("../helpers/jwt");
const seeder = require("../seeders/20261127090000-seed-demo-data");
const { queryInterface } = sequelize;

let store = {};
jest.mock("../helpers/cache", () => ({ getCache: jest.fn(), setCache: jest.fn() }));
jest.mock("../helpers/finnhub", () => ({ getProfile: jest.fn(), getCompanyNews: jest.fn(), getCryptoNews: jest.fn() }));
jest.mock("../helpers/gemini", () => ({ generateText: jest.fn() }));

const summary = "Apple adalah perusahaan teknologi asal Amerika Serikat. Harganya naik 0,43%. Berita terbaru membahas ETF.";
let token;

beforeAll(async () => {
  await seeder.up(queryInterface, Sequelize);
  token = signToken({ id: 1, email: "demo@mail.com" });
});

beforeEach(() => {
  jest.clearAllMocks();
  store = {
    "price:AAPL": { price: 355.58, change: 1.51, changePercent: 0.4265, updatedAt: "2026-11-25T21:00:00.000Z" },
    "news:AAPL": [{ headline: "Apple Leads on Wednesday", source: "Yahoo", url: "https://example.com/1", publishedAt: "2026-11-27T03:19:05.000Z" }],
  };
  getCache.mockImplementation(async (key) => store[key] ?? null);
  setCache.mockImplementation(async (key, value) => {
    store[key] = value;
  });
  getCompanyNews.mockResolvedValue([]);
  getCryptoNews.mockResolvedValue([{ headline: "Bitcoin rebounds", source: "CoinDesk", url: "https://example.com/2", publishedAt: "2026-11-27T08:00:00.000Z" }]);
  generateText.mockResolvedValue(summary);
});

afterAll(async () => {
  await seeder.down(queryInterface, Sequelize);
  await sequelize.close();
  await redis.close();
});

const get = (symbol) => request(app).get(`/assets/${symbol}/insight`).set("Authorization", `Bearer ${token}`);

describe("GET /assets/:symbol/insight", () => {
  test("401 - without a token", async () => {
    const { status, body } = await request(app).get("/assets/AAPL/insight");

    expect(status).toBe(401);
    expect(body).toEqual({ message: "Invalid token" });
  });

  test("404 - unknown symbol", async () => {
    const { status, body } = await get("GOLD");

    expect(status).toBe(404);
    expect(body).toEqual({ message: "Asset not found" });
    expect(generateText).not.toHaveBeenCalled();
  });

  test("200 - cache miss: Gemini is called once, the summary is cached for 6 hours", async () => {
    const { status, body } = await get("aapl");

    expect(status).toBe(200);
    expect(body).toEqual({ symbol: "AAPL", summary, generatedAt: expect.any(String), cached: false });
    expect(generateText).toHaveBeenCalledTimes(1);
    expect(setCache).toHaveBeenCalledWith("insight:AAPL", { summary, generatedAt: body.generatedAt }, 21600);
  });

  test("the prompt is built from the cached price and news, without a new Finnhub call", async () => {
    await get("AAPL");

    const prompt = generateText.mock.calls[0][0];
    expect(prompt).toContain("bahasa Indonesia");
    expect(prompt).toContain("Apple Inc. (AAPL), saham sektor Technology");
    expect(prompt).toContain("355.58 USD, perubahan 0.43%");
    expect(prompt).toContain("- Apple Leads on Wednesday");
    expect(getCompanyNews).not.toHaveBeenCalled();
  });

  test("200 - cache hit: Gemini is not called", async () => {
    const first = await get("AAPL");
    const second = await get("AAPL");

    expect(second.status).toBe(200);
    expect(second.body).toEqual({ symbol: "AAPL", summary, generatedAt: first.body.generatedAt, cached: true });
    expect(generateText).toHaveBeenCalledTimes(1);
  });

  test("200 - a coin uses the shared crypto news", async () => {
    const { status } = await get("BTC");

    expect(status).toBe(200);
    expect(getCryptoNews).toHaveBeenCalledTimes(1);
    expect(generateText.mock.calls[0][0]).toContain("- Bitcoin rebounds");
  });

  test("503 - Gemini fails (both models)", async () => {
    generateText.mockRejectedValue(new Error("timeout of 10000ms exceeded"));

    const { status, body } = await get("AAPL");

    expect(status).toBe(503);
    expect(body).toEqual({ message: "AI summary is not available right now" });
    expect(setCache).not.toHaveBeenCalledWith("insight:AAPL", expect.anything(), expect.anything());
  });

  test("503 - Redis down: Gemini is not called at all", async () => {
    getCache.mockRejectedValue(new Error("The client is offline"));

    const { status, body } = await get("AAPL");

    expect(status).toBe(503);
    expect(body).toEqual({ message: "AI summary is not available right now" });
    expect(generateText).not.toHaveBeenCalled();
  });
});

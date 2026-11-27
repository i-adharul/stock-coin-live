const redis = require("../config/redis");
const { getCache, setCache } = require("../helpers/cache");

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

beforeAll(async () => {
  if (!redis.isReady) await new Promise((resolve) => redis.once("ready", resolve));
  await redis.flushDb();
});

afterAll(async () => {
  await redis.flushDb();
  await redis.close();
});

describe("cache helper", () => {
  test("setCache stores a value as JSON and getCache returns it", async () => {
    await setCache("price:AAPL", { price: 231.42, changePercent: -0.51 }, 60);

    expect(await getCache("price:AAPL")).toEqual({ price: 231.42, changePercent: -0.51 });
    expect(await redis.ttl("price:AAPL")).toBeGreaterThan(55);
  });

  test("getCache returns null for a missing key", async () => {
    expect(await getCache("price:NOPE")).toBeNull();
  });

  test("a value is gone after its TTL", async () => {
    await setCache("insight:BTC", { summary: "Ringkasan" }, 1);
    expect(await getCache("insight:BTC")).toEqual({ summary: "Ringkasan" });

    await wait(1100);

    expect(await getCache("insight:BTC")).toBeNull();
  });
});

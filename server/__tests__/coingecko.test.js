const axios = require("axios");
const { getCoinPrices } = require("../helpers/coingecko");

jest.mock("axios");

beforeEach(() => {
  axios.get.mockReset();
});

describe("coingecko helper", () => {
  test("getCoinPrices asks for all coins in one call and maps the fields", async () => {
    axios.get.mockResolvedValue({
      data: {
        bitcoin: { usd: 101000, usd_market_cap: 2000000000000, usd_24h_change: 1, last_updated_at: 1795768501 },
        ethereum: { usd: 1730.96, usd_market_cap: 211707268696.98, usd_24h_change: -2.5, last_updated_at: 1795768501 },
      },
    });

    const prices = await getCoinPrices(["bitcoin", "ethereum"]);

    expect(axios.get).toHaveBeenCalledTimes(1);
    expect(axios.get).toHaveBeenCalledWith("https://api.coingecko.com/api/v3/simple/price", {
      params: {
        ids: "bitcoin,ethereum",
        vs_currencies: "usd",
        include_market_cap: true,
        include_24hr_change: true,
        include_last_updated_at: true,
      },
      timeout: 8000,
    });
    // +1% means the price was 100,000 a day ago, so the change is 1,000.
    expect(prices.bitcoin).toEqual({
      price: 101000,
      change: 1000,
      changePercent: 1,
      marketCap: 2000000000000,
      updatedAt: new Date(1795768501000).toISOString(),
    });
    expect(prices.ethereum.change).toBeCloseTo(1730.96 - 1730.96 / 0.975, 6);
    expect(prices.ethereum.change).toBeLessThan(0);
  });

  test("a stale coin (24 h change null) has a null change, a missing coin is left out", async () => {
    axios.get.mockResolvedValue({
      data: { bitcoin: { usd: 101000, usd_market_cap: 1, usd_24h_change: null, last_updated_at: 1795768501 } },
    });

    const prices = await getCoinPrices(["bitcoin", "solana"]);

    expect(prices.bitcoin.change).toBeNull();
    expect(prices.bitcoin.changePercent).toBeNull();
    expect(prices).not.toHaveProperty("solana");
  });

  test("errors are thrown to the caller", async () => {
    axios.get.mockRejectedValue({ response: { status: 429 }, message: "Request failed with status code 429" });

    await expect(getCoinPrices(["bitcoin"])).rejects.toMatchObject({ response: { status: 429 } });
  });
});

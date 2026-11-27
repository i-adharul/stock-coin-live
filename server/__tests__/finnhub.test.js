const axios = require("axios");
const { getQuote, getProfile, getCompanyNews, getCryptoNews } = require("../helpers/finnhub");

jest.mock("axios");

const news = Array.from({ length: 7 }, (_, i) => ({
  headline: `Headline ${i + 1}`,
  source: "Reuters",
  url: `https://example.com/${i + 1}`,
  datetime: 1795749545 + i,
  summary: "not needed",
}));

beforeAll(() => {
  process.env.FINNHUB_API_KEY = "test-key";
});

beforeEach(() => {
  axios.get.mockReset();
});

describe("finnhub helper", () => {
  test("getQuote calls /quote with the token and maps the fields", async () => {
    axios.get.mockResolvedValue({
      data: { c: 355.58, d: 1.51, dp: 0.4265, h: 356.75, l: 345.13, o: 353.475, pc: 354.07, t: 1795640400 },
    });

    const quote = await getQuote("AAPL");

    expect(axios.get).toHaveBeenCalledWith("https://finnhub.io/api/v1/quote", {
      params: { symbol: "AAPL" },
      headers: { "X-Finnhub-Token": "test-key" },
      timeout: 8000,
    });
    expect(quote).toEqual({
      price: 355.58,
      change: 1.51,
      changePercent: 0.4265,
      high: 356.75,
      low: 345.13,
      open: 353.475,
      previousClose: 354.07,
      updatedAt: "2026-11-25T21:00:00.000Z",
    });
  });

  test("getProfile maps the fields and turns the market cap from millions into dollars", async () => {
    axios.get.mockResolvedValue({
      data: { country: "US", exchange: "NASDAQ NMS - GLOBAL MARKET", marketCapitalization: 3480000.5, weburl: "https://www.apple.com/", logo: "x" },
    });

    const profile = await getProfile("AAPL");

    expect(axios.get.mock.calls[0][0]).toBe("https://finnhub.io/api/v1/stock/profile2");
    expect(axios.get.mock.calls[0][1].params).toEqual({ symbol: "AAPL" });
    expect(profile).toEqual({
      country: "US",
      exchange: "NASDAQ NMS - GLOBAL MARKET",
      marketCap: 3480000500000,
      website: "https://www.apple.com/",
    });
  });

  test("getCompanyNews sends the date range and returns the 5 latest items", async () => {
    axios.get.mockResolvedValue({ data: news });

    const result = await getCompanyNews("AAPL", "2026-11-20", "2026-11-27");

    expect(axios.get.mock.calls[0][0]).toBe("https://finnhub.io/api/v1/company-news");
    expect(axios.get.mock.calls[0][1].params).toEqual({ symbol: "AAPL", from: "2026-11-20", to: "2026-11-27" });
    expect(result).toHaveLength(5);
    expect(result[0]).toEqual({
      headline: "Headline 1",
      source: "Reuters",
      url: "https://example.com/1",
      publishedAt: "2026-11-27T03:19:05.000Z",
    });
  });

  test("getCryptoNews calls /news with the crypto category", async () => {
    axios.get.mockResolvedValue({ data: news });

    const result = await getCryptoNews();

    expect(axios.get.mock.calls[0][0]).toBe("https://finnhub.io/api/v1/news");
    expect(axios.get.mock.calls[0][1].params).toEqual({ category: "crypto" });
    expect(result.map((el) => el.headline)).toEqual(["Headline 1", "Headline 2", "Headline 3", "Headline 4", "Headline 5"]);
  });

  test("errors are thrown to the caller", async () => {
    axios.get.mockRejectedValue(new Error("timeout of 8000ms exceeded"));

    await expect(getQuote("AAPL")).rejects.toThrow("timeout of 8000ms exceeded");
  });
});

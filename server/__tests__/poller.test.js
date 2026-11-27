const { EventEmitter } = require("events");

jest.mock("../models", () => ({ Asset: { findAll: jest.fn() } }));
jest.mock("../helpers/finnhub");
jest.mock("../helpers/coingecko");
// With a factory, so the real cache module (and its Redis connection) is never loaded.
jest.mock("../helpers/cache", () => ({ setCache: jest.fn(), getCache: jest.fn() }));
jest.mock("../helpers/market");

const stocks = [{ symbol: "AAPL" }, { symbol: "MSFT" }];
const coins = [
  { symbol: "BTC", coingeckoId: "bitcoin" },
  { symbol: "ETH", coingeckoId: "ethereum" },
];
const quote = { price: 355.58, change: 1.51, changePercent: 0.42, high: 356.75, updatedAt: "2026-11-25T21:00:00.000Z" };
const btc = { price: 61724, change: 896.1, changePercent: 1.47, marketCap: 1, updatedAt: "x" };

let poller, Asset, getQuote, getCoinPrices, setCache, isMarketOpen;

// A fake Socket.IO server with only what the poller uses. Like the real one, the connected socket is
// removed before "disconnect" fires, but the engine client count drops only afterwards.
function fakeIo() {
  const io = new EventEmitter();
  io.sockets = { sockets: new Map() };
  io.engine = { clientsCount: 0 };
  let id = 0;
  io.connect = () => {
    const socket = new EventEmitter();
    socket.id = ++id;
    io.sockets.sockets.set(socket.id, socket);
    io.engine.clientsCount++;
    io.emit("connection", socket);
    return socket;
  };
  io.disconnect = (socket) => {
    io.sockets.sockets.delete(socket.id);
    socket.emit("disconnect");
    io.engine.clientsCount--;
  };
  return io;
}

beforeEach(() => {
  jest.useFakeTimers();
  // A fresh poller (and fresh mocks) for every test, so its "closing prices saved" flag starts clean.
  jest.resetModules();
  poller = require("../poller");
  ({ Asset } = require("../models"));
  ({ getQuote } = require("../helpers/finnhub"));
  ({ getCoinPrices } = require("../helpers/coingecko"));
  ({ setCache } = require("../helpers/cache"));
  ({ isMarketOpen } = require("../helpers/market"));
  Asset.findAll.mockImplementation(({ where }) => (where.type === "stock" ? stocks : coins));
  getQuote.mockResolvedValue(quote);
  getCoinPrices.mockResolvedValue({ bitcoin: btc, ethereum: btc });
  setCache.mockResolvedValue();
  isMarketOpen.mockReturnValue(true);
  jest.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  poller.stop();
  jest.useRealTimers();
});

describe("poller", () => {
  test("writes every stock and coin price to the cache with a TTL", async () => {
    poller.start();
    await jest.advanceTimersByTimeAsync(0);

    expect(getQuote).toHaveBeenCalledTimes(2);
    expect(getCoinPrices).toHaveBeenCalledTimes(1);
    expect(getCoinPrices).toHaveBeenCalledWith(["bitcoin", "ethereum"]);
    expect(setCache).toHaveBeenCalledWith("price:AAPL", quote, 604800);
    expect(setCache).toHaveBeenCalledWith("price:MSFT", quote, 604800);
    expect(setCache).toHaveBeenCalledWith("price:BTC", btc, 604800);
    expect(setCache).toHaveBeenCalledWith("price:ETH", btc, 604800);
  });

  test("polls again every 30 seconds while the market is open", async () => {
    poller.start();
    await jest.advanceTimersByTimeAsync(60000);

    expect(getQuote).toHaveBeenCalledTimes(6);
    expect(getCoinPrices).toHaveBeenCalledTimes(3);
  });

  test("market closed: stocks are fetched once at the start, coins keep going", async () => {
    isMarketOpen.mockReturnValue(false);
    poller.start();
    await jest.advanceTimersByTimeAsync(90000);

    expect(getQuote).toHaveBeenCalledTimes(2);
    expect(getCoinPrices).toHaveBeenCalledTimes(4);
  });

  test("market closes: one more stock fetch for the closing prices, then none", async () => {
    poller.start();
    await jest.advanceTimersByTimeAsync(0);
    isMarketOpen.mockReturnValue(false);
    await jest.advanceTimersByTimeAsync(90000);

    expect(getQuote).toHaveBeenCalledTimes(4);
  });

  test("API errors are logged once per poll and do not stop the poller", async () => {
    getQuote.mockRejectedValue(new Error("timeout of 8000ms exceeded"));
    getCoinPrices.mockRejectedValue(new Error("Request failed with status code 429"));
    poller.start();
    await jest.advanceTimersByTimeAsync(30000);

    expect(console.log).toHaveBeenCalledWith("Stock poll: 2 of 2 failed, old prices kept");
    expect(console.log).toHaveBeenCalledWith("Coin poll failed, old prices kept: Request failed with status code 429");
    expect(setCache).not.toHaveBeenCalled();

    getQuote.mockResolvedValue(quote);
    getCoinPrices.mockResolvedValue({ bitcoin: btc, ethereum: btc });
    await jest.advanceTimersByTimeAsync(30000);

    expect(setCache).toHaveBeenCalledWith("price:AAPL", quote, 604800);
    expect(setCache).toHaveBeenCalledWith("price:BTC", btc, 604800);
  });

  test("a slow poll is not overlapped by the next tick", async () => {
    // Every quote takes 40 s, so one poll of 2 stocks lasts 80 s.
    getQuote.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve(quote), 40000)));
    poller.start();
    await jest.advanceTimersByTimeAsync(75000);

    expect(getQuote).toHaveBeenCalledTimes(2); // ticks at 30 s and 60 s were skipped
    expect(getCoinPrices).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(15000); // first poll ends at 80 s, the 90 s tick runs
    expect(getQuote).toHaveBeenCalledTimes(3);
  });

  test("a database error does not crash the poller", async () => {
    Asset.findAll.mockRejectedValue(new Error("connection refused"));
    poller.start();
    await jest.advanceTimersByTimeAsync(30000);

    expect(console.log).toHaveBeenCalledWith("Poll failed: connection refused");
  });

  test("starts with the first client and stops when the last client leaves", async () => {
    const io = fakeIo();
    poller.watch(io);
    await jest.advanceTimersByTimeAsync(60000);
    expect(getCoinPrices).not.toHaveBeenCalled();

    const first = io.connect();
    const second = io.connect();
    await jest.advanceTimersByTimeAsync(0);
    expect(getCoinPrices).toHaveBeenCalledTimes(1); // the second client does not start a second poller

    io.disconnect(first);
    await jest.advanceTimersByTimeAsync(30000);
    expect(getCoinPrices).toHaveBeenCalledTimes(2); // one client is still watching

    io.disconnect(second);
    await jest.advanceTimersByTimeAsync(90000);
    expect(getCoinPrices).toHaveBeenCalledTimes(2); // nobody is watching: no more calls
  });

  describe('"prices" event', () => {
    let io, events;

    beforeEach(() => {
      io = fakeIo();
      events = [];
      io.on("prices", (data) => events.push(data));
      poller.watch(io);
    });

    test("the first poll sends every price, in the api_doc shape", async () => {
      io.connect();
      await jest.advanceTimersByTimeAsync(0);

      expect(events).toHaveLength(1);
      // Stocks and coins are polled at the same time, so the order is not fixed.
      const bySymbol = Object.fromEntries(events[0].map((el) => [el.symbol, el]));
      expect(Object.keys(bySymbol).sort()).toEqual(["AAPL", "BTC", "ETH", "MSFT"]);
      expect(bySymbol.AAPL).toEqual({
        symbol: "AAPL",
        price: 355.58,
        change: 1.51,
        changePercent: 0.42,
        updatedAt: "2026-11-25T21:00:00.000Z",
      });
      expect(bySymbol.BTC).toEqual({ symbol: "BTC", price: 61724, change: 896.1, changePercent: 1.47, updatedAt: "x" });
    });

    test("nothing is sent when no price changed", async () => {
      io.connect();
      await jest.advanceTimersByTimeAsync(30000);

      expect(getCoinPrices).toHaveBeenCalledTimes(2);
      expect(events).toHaveLength(1);
    });

    test("only the assets whose price changed are sent", async () => {
      io.connect();
      await jest.advanceTimersByTimeAsync(0);
      getCoinPrices.mockResolvedValue({ bitcoin: { ...btc, price: 61800, updatedAt: "y" }, ethereum: btc });
      await jest.advanceTimersByTimeAsync(30000);

      expect(events).toHaveLength(2);
      expect(events[1]).toEqual([{ symbol: "BTC", price: 61800, change: 896.1, changePercent: 1.47, updatedAt: "y" }]);
    });
  });
});

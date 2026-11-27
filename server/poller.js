const { Asset } = require("./models");
const { getQuote } = require("./helpers/finnhub");
const { getCoinPrices } = require("./helpers/coingecko");
const { setCache } = require("./helpers/cache");
const { isMarketOpen } = require("./helpers/market");

const INTERVAL = 30 * 1000;
// A price stays in Redis long after the last poll, so a closed market or a failing API still shows
// the last known price (VX-05). How old it is comes from updatedAt, not from the TTL.
const PRICE_TTL = 7 * 24 * 60 * 60;

let timer = null;
let polling = false;
let closingPricesSaved = false;

async function pollStocks() {
  // While the market is closed the prices do not move: fetch them once, then wait for the next open.
  if (isMarketOpen()) {
    closingPricesSaved = false;
  } else if (closingPricesSaved) {
    return;
  }

  const stocks = await Asset.findAll({ where: { type: "stock" } });
  let failed = 0;
  for (const stock of stocks) {
    try {
      const quote = await getQuote(stock.symbol);
      await setCache(`price:${stock.symbol}`, quote, PRICE_TTL);
    } catch (err) {
      failed++;
    }
  }

  if (failed) console.log(`Stock poll: ${failed} of ${stocks.length} failed, old prices kept`);
  if (!isMarketOpen() && !failed) closingPricesSaved = true;
}

async function pollCoins() {
  try {
    const coins = await Asset.findAll({ where: { type: "coin" } });
    const prices = await getCoinPrices(coins.map((el) => el.coingeckoId));
    for (const coin of coins) {
      if (prices[coin.coingeckoId]) await setCache(`price:${coin.symbol}`, prices[coin.coingeckoId], PRICE_TTL);
    }
  } catch (err) {
    console.log(`Coin poll failed, old prices kept: ${err.message}`);
  }
}

async function poll() {
  // 20 stock calls with an 8 s timeout can take longer than 30 s; skip a tick instead of doubling the calls.
  if (polling) return;
  polling = true;
  try {
    await Promise.all([pollStocks(), pollCoins()]);
  } catch (err) {
    // For example the database is down: the server keeps running and the next poll tries again.
    console.log(`Poll failed: ${err.message}`);
  } finally {
    polling = false;
  }
}

function start() {
  if (timer) return;
  poll();
  timer = setInterval(poll, INTERVAL);
}

function stop() {
  clearInterval(timer);
  timer = null;
}

// The poller runs only while at least one browser is connected, so the free API quotas are not used
// when nobody is watching.
function watch(io) {
  io.on("connection", (socket) => {
    start();
    socket.on("disconnect", () => {
      // Count sockets, not engine clients: the engine count drops only after this handler has run.
      if (io.sockets.sockets.size === 0) stop();
    });
  });
}

module.exports = { watch, start, stop };

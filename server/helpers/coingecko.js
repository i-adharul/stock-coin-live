const axios = require("axios");

// One call for all coins, no API key (CoinGecko keyless public API).
async function getCoinPrices(ids) {
  const { data } = await axios.get("https://api.coingecko.com/api/v3/simple/price", {
    params: {
      ids: ids.join(","),
      vs_currencies: "usd",
      include_market_cap: true,
      include_24hr_change: true,
      include_last_updated_at: true,
    },
    timeout: 8000,
  });

  const prices = {};
  ids.forEach((id) => {
    const coin = data[id];
    if (!coin) return;
    const percent = coin.usd_24h_change;
    prices[id] = {
      price: coin.usd,
      // CoinGecko only gives the 24 h change in percent, so the change in dollars is worked out from it.
      change: percent == null ? null : coin.usd - coin.usd / (1 + percent / 100),
      changePercent: percent,
      marketCap: coin.usd_market_cap,
      updatedAt: new Date(coin.last_updated_at * 1000).toISOString(),
    };
  });
  return prices;
}

module.exports = { getCoinPrices };

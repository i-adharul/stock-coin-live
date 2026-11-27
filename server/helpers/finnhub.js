const axios = require("axios");

async function get(path, params) {
  const { data } = await axios.get(`https://finnhub.io/api/v1${path}`, {
    params,
    headers: { "X-Finnhub-Token": process.env.FINNHUB_API_KEY },
    timeout: 8000,
  });
  return data;
}

function toNews(items) {
  return items.slice(0, 5).map((el) => ({
    headline: el.headline,
    source: el.source,
    url: el.url,
    publishedAt: new Date(el.datetime * 1000).toISOString(),
  }));
}

async function getQuote(symbol) {
  const data = await get("/quote", { symbol });
  return {
    price: data.c,
    change: data.d,
    changePercent: data.dp,
    high: data.h,
    low: data.l,
    open: data.o,
    previousClose: data.pc,
    updatedAt: new Date(data.t * 1000).toISOString(),
  };
}

async function getProfile(symbol) {
  const data = await get("/stock/profile2", { symbol });
  return {
    country: data.country,
    exchange: data.exchange,
    // Finnhub gives the market cap in millions of USD.
    marketCap: Math.round(data.marketCapitalization * 1000000),
    website: data.weburl,
  };
}

async function getCompanyNews(symbol, from, to) {
  return toNews(await get("/company-news", { symbol, from, to }));
}

async function getCryptoNews() {
  return toNews(await get("/news", { category: "crypto" }));
}

module.exports = { getQuote, getProfile, getCompanyNews, getCryptoNews };

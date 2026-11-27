const redis = require("../config/redis");

async function getCache(key) {
  const value = await redis.get(key);
  return value ? JSON.parse(value) : null;
}

async function setCache(key, value, ttlSeconds) {
  await redis.set(key, JSON.stringify(value), { expiration: { type: "EX", value: ttlSeconds } });
}

module.exports = { getCache, setCache };

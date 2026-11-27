require("dotenv").config({ quiet: true });
const { createClient } = require("redis");

const url = process.env.NODE_ENV === "test" ? process.env.REDIS_URL_TEST : process.env.REDIS_URL;

// Fail fast instead of queueing commands while Redis is down, so /health and the cache fallback answer quickly.
const redis = createClient({ url, disableOfflineQueue: true });

redis.on("error", (err) => console.log("Redis error:", err.message));
redis.connect().catch(() => {});

module.exports = redis;

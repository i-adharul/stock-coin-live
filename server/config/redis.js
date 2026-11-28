require("dotenv").config({ quiet: true });
const { createClient } = require("redis");

const url = process.env.NODE_ENV === "test" ? process.env.REDIS_URL_TEST : process.env.REDIS_URL;

// Fail fast instead of queueing commands while Redis is down, so /health and the cache fallback answer quickly.
const redis = createClient({ url, disableOfflineQueue: true });

// While Redis is down the client retries again and again; log once per outage, with the error code
// (a refused connection has an empty message).
let down = false;
redis.on("error", (err) => {
  if (down) return;
  down = true;
  console.log("Redis error:", err.code || err.message);
});
redis.on("ready", () => {
  if (down) console.log("Redis connected again");
  down = false;
});
redis.connect().catch(() => {});

module.exports = redis;

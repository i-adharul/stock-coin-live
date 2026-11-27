const app = require("../app");
const request = require("supertest");
const { sequelize } = require("../models");
const redis = require("../config/redis");

beforeAll(async () => {
  if (!redis.isReady) await new Promise((resolve) => redis.once("ready", resolve));
});

afterAll(async () => {
  await sequelize.close();
  await redis.close();
});

describe("GET /health", () => {
  test("200 - should report the API, database, and Redis are up", async () => {
    const { status, body } = await request(app).get("/health");

    expect(status).toBe(200);
    expect(body).toEqual({ status: "ok", database: "ok", redis: "ok" });
  });

  test("503 - should report the database is down", async () => {
    jest.spyOn(sequelize, "authenticate").mockRejectedValueOnce(new Error("connection refused"));

    const { status, body } = await request(app).get("/health");

    expect(status).toBe(503);
    expect(body).toEqual({ status: "error", database: "error", redis: "ok" });
  });

  test("503 - should report Redis is down", async () => {
    jest.spyOn(redis, "ping").mockRejectedValueOnce(new Error("The client is offline"));

    const { status, body } = await request(app).get("/health");

    expect(status).toBe(503);
    expect(body).toEqual({ status: "error", database: "ok", redis: "error" });
  });
});

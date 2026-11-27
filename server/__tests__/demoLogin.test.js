const app = require("../app");
const request = require("supertest");
const { User, sequelize } = require("../models");
const { verifyToken } = require("../helpers/jwt");
const redis = require("../config/redis");
const { queryInterface } = sequelize;

const originalDemoMode = process.env.DEMO_MODE;
const options = { truncate: true, cascade: true, restartIdentity: true };

beforeAll(async () => {
  await queryInterface.bulkDelete("Users", null, options);
  // A registered user comes first on purpose: demo login must pick the demo account by email.
  await User.create({ email: "other@mail.com", password: "other123" });
  // The test database is not seeded, so the demo account is created here.
  await User.create({ email: "demo@mail.com", password: "demo123" });
});

beforeEach(() => {
  process.env.DEMO_MODE = "true";
});

afterAll(async () => {
  process.env.DEMO_MODE = originalDemoMode;
  await queryInterface.bulkDelete("Users", null, options);
  await sequelize.close();
  await redis.close();
});

describe("POST /demo-login", () => {
  test("200 - should log in as the demo user", async () => {
    const { status, body } = await request(app).post("/demo-login");

    expect(status).toBe(200);
    expect(body).toEqual({ access_token: expect.any(String), email: "demo@mail.com" });
    expect(verifyToken(body.access_token)).toMatchObject({ id: 2, email: "demo@mail.com" });
  });

  test("404 - should not exist when DEMO_MODE is off", async () => {
    process.env.DEMO_MODE = "false";
    const { status, body } = await request(app).post("/demo-login");

    expect(status).toBe(404);
    expect(body).toEqual({ message: "Not found" });
  });

  test("404 - should not exist when DEMO_MODE is not set", async () => {
    delete process.env.DEMO_MODE;
    const { status, body } = await request(app).post("/demo-login");

    expect(status).toBe(404);
    expect(body).toEqual({ message: "Not found" });
  });

  test("404 - should fail when the demo user is missing", async () => {
    await User.destroy({ where: { email: "demo@mail.com" } });
    const { status, body } = await request(app).post("/demo-login");

    expect(status).toBe(404);
    expect(body).toEqual({ message: "Not found" });
  });
});

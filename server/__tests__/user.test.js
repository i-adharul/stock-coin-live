const app = require("../app");
const request = require("supertest");
const { sequelize } = require("../models");
const { verifyToken } = require("../helpers/jwt");
const redis = require("../config/redis");
const { queryInterface } = sequelize;

const user1 = {
  email: "user.test@mail.com",
  password: "usertest",
};

beforeAll(async () => {
  await queryInterface.bulkDelete("Users", null, { truncate: true, cascade: true, restartIdentity: true });
});

afterAll(async () => {
  await queryInterface.bulkDelete("Users", null, { truncate: true, cascade: true, restartIdentity: true });
  await sequelize.close();
  await redis.close();
});

describe("POST /register", () => {
  test("201 - should create a user", async () => {
    const { status, body } = await request(app).post("/register").send(user1);

    expect(status).toBe(201);
    expect(body).toHaveProperty("id", expect.any(Number));
    expect(body).toHaveProperty("email", user1.email);
    expect(body).not.toHaveProperty("password");
  });

  test("400 - should fail when there is no body", async () => {
    const { status, body } = await request(app).post("/register");

    expect(status).toBe(400);
    expect(body).toHaveProperty("message", "Email is required");
  });

  test("400 - should fail when email is missing", async () => {
    const { status, body } = await request(app).post("/register").send({ password: "qweqwe" });

    expect(status).toBe(400);
    expect(body).toHaveProperty("message", "Email is required");
  });

  test("400 - should fail when email is empty", async () => {
    const { status, body } = await request(app).post("/register").send({ email: "", password: "qweqwe" });

    expect(status).toBe(400);
    expect(body).toHaveProperty("message", "Email is required");
  });

  test("400 - should fail when email format is invalid", async () => {
    const { status, body } = await request(app).post("/register").send({ email: "random", password: "qweqwe" });

    expect(status).toBe(400);
    expect(body).toHaveProperty("message", "Invalid email format");
  });

  test("400 - should fail when email is already registered", async () => {
    const { status, body } = await request(app).post("/register").send(user1);

    expect(status).toBe(400);
    expect(body).toHaveProperty("message", "Email must be unique");
  });

  test("400 - should fail when password is missing", async () => {
    const { status, body } = await request(app).post("/register").send({ email: "new@mail.com" });

    expect(status).toBe(400);
    expect(body).toHaveProperty("message", "Password is required");
  });

  test("400 - should fail when password is empty", async () => {
    const { status, body } = await request(app).post("/register").send({ email: "new@mail.com", password: "" });

    expect(status).toBe(400);
    expect(body).toHaveProperty("message", "Password is required");
  });

  test("400 - should fail when password is shorter than 5 characters", async () => {
    const { status, body } = await request(app).post("/register").send({ email: "new@mail.com", password: "1234" });

    expect(status).toBe(400);
    expect(body).toHaveProperty("message", "Password must be at least 5 characters");
  });
});

describe("POST /login", () => {
  test("200 - should return access_token and email", async () => {
    const { status, body } = await request(app).post("/login").send(user1);

    expect(status).toBe(200);
    expect(body).toHaveProperty("access_token", expect.any(String));
    expect(body).toHaveProperty("email", user1.email);

    const payload = verifyToken(body.access_token);
    expect(payload).toMatchObject({ id: expect.any(Number), email: user1.email });
  });

  test("400 - should fail when there is no body", async () => {
    const { status, body } = await request(app).post("/login");

    expect(status).toBe(400);
    expect(body).toHaveProperty("message", "Email is required");
  });

  test("400 - should fail when email is missing", async () => {
    const { status, body } = await request(app).post("/login").send({ password: user1.password });

    expect(status).toBe(400);
    expect(body).toHaveProperty("message", "Email is required");
  });

  test("400 - should fail when password is missing", async () => {
    const { status, body } = await request(app).post("/login").send({ email: user1.email });

    expect(status).toBe(400);
    expect(body).toHaveProperty("message", "Password is required");
  });

  test("401 - should fail when email is not registered", async () => {
    const { status, body } = await request(app)
      .post("/login")
      .send({ email: "hello@mail.com", password: "salahpassword" });

    expect(status).toBe(401);
    expect(body).toHaveProperty("message", "Invalid email/password");
  });

  test("401 - should fail when password is wrong", async () => {
    const { status, body } = await request(app)
      .post("/login")
      .send({ email: user1.email, password: "salahpassword" });

    expect(status).toBe(401);
    expect(body).toHaveProperty("message", "Invalid email/password");
  });
});

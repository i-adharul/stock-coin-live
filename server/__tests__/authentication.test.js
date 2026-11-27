const jwt = require("jsonwebtoken");
const authentication = require("../middlewares/authentication");
const errorHandler = require("../middlewares/errorHandler");
const { signToken } = require("../helpers/jwt");
const { User, sequelize } = require("../models");
const { queryInterface } = sequelize;

let user;

// No protected route exists yet, so the middleware is called directly.
// Errors go through errorHandler to check the real response.
async function run(authorization) {
  const req = { headers: authorization ? { authorization } : {} };
  const res = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  let passed = false;
  await authentication(req, res, (err) => {
    if (err) errorHandler(err, req, res, () => {});
    else passed = true;
  });
  return { req, res, passed };
}

beforeAll(async () => {
  await queryInterface.bulkDelete("Users", null, { truncate: true, cascade: true, restartIdentity: true });
  user = await User.create({ email: "auth.test@mail.com", password: "authtest" });
});

afterAll(async () => {
  await queryInterface.bulkDelete("Users", null, { truncate: true, cascade: true, restartIdentity: true });
  await sequelize.close();
});

describe("authentication middleware", () => {
  test("passes and sets req.loginInfo from the database user", async () => {
    // Payload email differs on purpose: loginInfo must come from the database.
    const token = signToken({ id: user.id, email: "old@mail.com" });
    const { req, passed } = await run(`Bearer ${token}`);

    expect(passed).toBe(true);
    expect(req.loginInfo).toEqual({ id: user.id, email: "auth.test@mail.com" });
  });

  test("401 - no Authorization header", async () => {
    const { res, passed } = await run();

    expect(passed).toBe(false);
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: "Invalid token" });
  });

  test("401 - header without Bearer", async () => {
    const token = signToken({ id: user.id });
    const { res } = await run(`Token ${token}`);

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: "Invalid token" });
  });

  test("401 - Bearer without a token", async () => {
    const { res } = await run("Bearer");

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: "Invalid token" });
  });

  test("401 - broken token", async () => {
    const { res } = await run("Bearer not-a-real-token");

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: "Invalid token" });
  });

  test("401 - token signed with another secret", async () => {
    const token = jwt.sign({ id: user.id }, "another-secret");
    const { res } = await run(`Bearer ${token}`);

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: "Invalid token" });
  });

  test("401 - valid token but the user no longer exists", async () => {
    const token = signToken({ id: 9999, email: "gone@mail.com" });
    const { res, passed } = await run(`Bearer ${token}`);

    expect(passed).toBe(false);
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: "Invalid token" });
  });
});

const { ValidationError, UniqueConstraintError, ValidationErrorItem } = require("sequelize");
const errorHandler = require("../middlewares/errorHandler");

// No route throws errors yet, so the handler is called directly with a fake res.
function run(err) {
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
  errorHandler(err, {}, res, () => {});
  return res;
}

describe("errorHandler", () => {
  test("400 - BadRequest uses the thrown message", () => {
    const res = run({ name: "BadRequest", message: "assetId is required" });
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ message: "assetId is required" });
  });

  test("400 - SequelizeValidationError uses the first validation message", () => {
    const err = new ValidationError("Validation error", [
      new ValidationErrorItem("Email is required"),
      new ValidationErrorItem("Password is required"),
    ]);
    const res = run(err);
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ message: "Email is required" });
  });

  test("400 - SequelizeUniqueConstraintError uses the first message", () => {
    const err = new UniqueConstraintError({
      errors: [new ValidationErrorItem("Email must be unique")],
    });
    const res = run(err);
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ message: "Email must be unique" });
  });

  test("401 - Unauthorized uses the thrown message", () => {
    const res = run({ name: "Unauthorized", message: "Invalid email/password" });
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: "Invalid email/password" });
  });

  test("401 - Unauthorized without a message answers Invalid token", () => {
    const res = run({ name: "Unauthorized" });
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: "Invalid token" });
  });

  test("401 - JsonWebTokenError and TokenExpiredError answer Invalid token", () => {
    expect(run({ name: "JsonWebTokenError", message: "jwt malformed" }).body).toEqual({ message: "Invalid token" });
    expect(run({ name: "TokenExpiredError", message: "jwt expired" }).statusCode).toBe(401);
  });

  test("404 - NotFound uses the thrown message", () => {
    const res = run({ name: "NotFound", message: "Asset not found" });
    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ message: "Asset not found" });
  });

  test("404 - NotFound without a message answers Not found", () => {
    const res = run({ name: "NotFound" });
    expect(res.body).toEqual({ message: "Not found" });
  });

  test("503 - ServiceUnavailable uses the thrown message", () => {
    const res = run({ name: "ServiceUnavailable", message: "AI summary is not available right now" });
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ message: "AI summary is not available right now" });
  });

  test("500 - unknown errors answer Internal server error", () => {
    jest.spyOn(console, "log").mockImplementation(() => {});
    const res = run(new Error("boom"));
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ message: "Internal server error" });
  });
});

function errorHandler(err, req, res, next) {
  let status = 500;
  let message = "Internal server error";

  if (err.name === "SequelizeValidationError" || err.name === "SequelizeUniqueConstraintError") {
    status = 400;
    message = err.errors[0].message;
  }

  if (err.name === "BadRequest") {
    status = 400;
    message = err.message;
  }

  if (err.name === "Unauthorized") {
    status = 401;
    message = err.message || "Invalid token";
  }

  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Invalid token";
  }

  if (err.name === "NotFound") {
    status = 404;
    message = err.message || "Not found";
  }

  if (err.name === "ServiceUnavailable") {
    status = 503;
    message = err.message;
  }

  if (status === 500) console.log(err);

  res.status(status).json({ message });
}

module.exports = errorHandler;

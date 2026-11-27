const { verifyToken } = require("../helpers/jwt");
const { User } = require("../models");

async function authentication(req, res, next) {
  try {
    const { authorization } = req.headers;
    if (!authorization) throw { name: "Unauthorized", message: "Invalid token" };

    const [type, token] = authorization.split(" ");
    if (type !== "Bearer" || !token) throw { name: "Unauthorized", message: "Invalid token" };

    const payload = verifyToken(token);

    // The demo data is reset daily, so an old token can point to a user that no longer exists.
    const user = await User.findByPk(payload.id);
    if (!user) throw { name: "Unauthorized", message: "Invalid token" };

    req.loginInfo = { id: user.id, email: user.email };

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = authentication;

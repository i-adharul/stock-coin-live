const { User } = require("../models");
const { comparePassword } = require("../helpers/bcrypt");
const { signToken } = require("../helpers/jwt");

class UserController {
  static async register(req, res, next) {
    try {
      const { email, password } = req.body || {};

      const user = await User.create({ email, password });

      res.status(201).json({
        id: user.id,
        email: user.email,
      });
    } catch (err) {
      next(err);
    }
  }

  static async login(req, res, next) {
    try {
      const { email, password } = req.body || {};

      if (!email) throw { name: "BadRequest", message: "Email is required" };
      if (!password) throw { name: "BadRequest", message: "Password is required" };

      const user = await User.findOne({ where: { email } });

      if (!user || !comparePassword(password, user.password)) {
        throw { name: "Unauthorized", message: "Invalid email/password" };
      }

      const access_token = signToken({ id: user.id, email: user.email });

      res.status(200).json({
        access_token,
        email: user.email,
      });
    } catch (err) {
      next(err);
    }
  }

  static async demoLogin(req, res, next) {
    try {
      // Read on every request (not at start) so it can be switched off without a code change.
      if (process.env.DEMO_MODE !== "true") throw { name: "NotFound", message: "Not found" };

      const user = await User.findOne({ where: { email: "demo@mail.com" } });
      if (!user) throw { name: "NotFound", message: "Not found" };

      const access_token = signToken({ id: user.id, email: user.email });

      res.status(200).json({
        access_token,
        email: user.email,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = UserController;

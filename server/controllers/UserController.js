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
}

module.exports = UserController;

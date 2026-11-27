const { User } = require("../models");
const { signToken } = require("../helpers/jwt");

class UserController {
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

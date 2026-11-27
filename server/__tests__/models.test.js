const { User, Asset, Watchlist, sequelize } = require("../models");
const { comparePassword } = require("../helpers/bcrypt");
const { queryInterface } = sequelize;

const options = { truncate: true, cascade: true, restartIdentity: true };

beforeAll(async () => {
  await queryInterface.bulkDelete("Users", null, options);
  await queryInterface.bulkDelete("Assets", null, options);
});

afterAll(async () => {
  await queryInterface.bulkDelete("Users", null, options);
  await queryInterface.bulkDelete("Assets", null, options);
  await sequelize.close();
});

describe("models", () => {
  test("User password is hashed before it is saved", async () => {
    const user = await User.create({ email: "user@mail.com", password: "12345" });
    expect(user.password).not.toBe("12345");
    expect(comparePassword("12345", user.password)).toBe(true);
  });

  test("Asset type must be stock or coin", async () => {
    await expect(Asset.create({ symbol: "GOLD", name: "Gold", type: "metal" })).rejects.toMatchObject({
      name: "SequelizeValidationError",
      errors: [expect.objectContaining({ message: "Type must be stock or coin" })],
    });
  });

  test("the same asset cannot be in one user's watchlist twice", async () => {
    const user = await User.findOne({ where: { email: "user@mail.com" } });
    const asset = await Asset.create({ symbol: "BTC", name: "Bitcoin", type: "coin", coingeckoId: "bitcoin" });

    await Watchlist.create({ UserId: user.id, AssetId: asset.id });
    await expect(Watchlist.create({ UserId: user.id, AssetId: asset.id })).rejects.toMatchObject({
      name: "SequelizeUniqueConstraintError",
    });
    expect(await Watchlist.count()).toBe(1);
  });
});

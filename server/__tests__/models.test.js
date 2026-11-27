const { Asset, sequelize } = require("../models");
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
  test("Asset type must be stock or coin", async () => {
    await expect(Asset.create({ symbol: "GOLD", name: "Gold", type: "metal" })).rejects.toMatchObject({
      name: "SequelizeValidationError",
      errors: [expect.objectContaining({ message: "Type must be stock or coin" })],
    });
  });
});

"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Watchlist extends Model {
    static associate(models) {
      Watchlist.belongsTo(models.User);
      Watchlist.belongsTo(models.Asset);
    }
  }
  Watchlist.init(
    {
      UserId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { notNull: { msg: "UserId is required" } },
      },
      AssetId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { notNull: { msg: "assetId is required" } },
      },
    },
    {
      sequelize,
      modelName: "Watchlist",
    }
  );
  return Watchlist;
};

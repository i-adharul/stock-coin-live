"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Asset extends Model {
    static associate(models) {
      Asset.hasMany(models.Watchlist);
    }
  }
  Asset.init(
    {
      symbol: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: { msg: "Symbol must be unique" },
        validate: {
          notNull: { msg: "Symbol is required" },
          notEmpty: { msg: "Symbol is required" },
        },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notNull: { msg: "Name is required" },
          notEmpty: { msg: "Name is required" },
        },
      },
      type: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notNull: { msg: "Type is required" },
          isIn: { args: [["stock", "coin"]], msg: "Type must be stock or coin" },
        },
      },
      sector: DataTypes.STRING,
      coingeckoId: DataTypes.STRING,
      logoUrl: DataTypes.STRING,
    },
    {
      sequelize,
      modelName: "Asset",
    }
  );
  return Asset;
};

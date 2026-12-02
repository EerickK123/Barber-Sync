import { db_pool } from "../../../config/db-config";
import { DataTypes, ModelDefined } from "sequelize";
import { SubscriptionHistoryAttributes } from "./types/subscription_history.types";

export const SubscriptionHistory: ModelDefined<
  SubscriptionHistoryAttributes,
  {}
> = db_pool.define(
  "SubscriptionHistory",
  {
    subscription_history_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    subscription_history_admin: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    subscription_history_tier: {
      type: DataTypes.TINYINT,
      allowNull: false,
    },
    subscription_history_action: {
      type: DataTypes.STRING(24),
      allowNull: false,
    },
    subscription_history_started_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    subscription_history_expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    subscription_history_actor: {
      type: DataTypes.STRING(36),
      allowNull: true,
    },
    subscription_history_reason: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    subscription_history_created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  { tableName: "subscription_history", timestamps: false },
);

import { db_pool } from "../../../config/db-config";
import { DataTypes, ModelDefined } from "sequelize";
import { ActiveSubscriptionAttributes } from "./types/active_subscription.types";

export const ActiveSubscription: ModelDefined<
  ActiveSubscriptionAttributes,
  {}
> = db_pool.define(
  "ActiveSubscription",
  {
    active_subscription_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    active_subscription_admin: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    active_subscription_tier: { type: DataTypes.TINYINT, allowNull: false },
    active_subscription_is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    active_subscription_started_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    active_subscription_expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  { tableName: "active_subscriptions", timestamps: false },
);

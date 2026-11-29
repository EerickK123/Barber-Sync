import { db_pool } from "../../../config/db-config";
import { DataTypes, ModelDefined } from "sequelize";
import { SubTierAttributes } from "./types/sub_tier.types";

export const SubTier: ModelDefined<SubTierAttributes, {}> = db_pool.define(
  "SubTier",
  {
    sub_tier_id: {
      type: DataTypes.TINYINT,
      primaryKey: true,
      allowNull: false,
    },
    sub_tier_name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    sub_tier_price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    sub_tier_max_barbershops: { type: DataTypes.SMALLINT, allowNull: false },
    sub_tier_max_gallery_photos: { type: DataTypes.SMALLINT, allowNull: false },
    sub_tier_max_gallery_videos: { type: DataTypes.SMALLINT, allowNull: false },
    sub_tier_gallery_video_max_seconds: {
      type: DataTypes.SMALLINT,
      allowNull: false,
      defaultValue: 0,
    },
    sub_tier_max_employees: { type: DataTypes.SMALLINT, allowNull: false },
    sub_tier_max_services: { type: DataTypes.SMALLINT, allowNull: false },
    sub_tier_cover_video_allowed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    sub_tier_cover_video_max_seconds: {
      type: DataTypes.SMALLINT,
      allowNull: false,
      defaultValue: 0,
    },
  },
  { tableName: "sub_tiers", timestamps: false },
);

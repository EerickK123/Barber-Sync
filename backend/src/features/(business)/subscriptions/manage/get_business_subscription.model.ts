import {
  ActiveSubscription,
  Admin,
  Barbershop,
  BarbershopGallery,
  Employee,
  ServiceByBarbershop,
  SubTier,
  SubscriptionHistory,
} from "../../../../global/db/model";
import { isSubscriptionExpired } from "../../../../global/helpers/subscription/subscription.helper";
import { SubTierAttributes } from "../../../../global/db/model/tables/sub_tier/types/sub_tier.types";

export const findAdminIdByUserUuid = async (
  userUuid: string,
): Promise<number | null> => {
  const admin = await Admin.findOne({
    where: { admin_user: userUuid },
    attributes: ["admin_id"],
  });
  return admin ? (admin.getDataValue("admin_id") as number) : null;
};

export const findBusinessSubscription = async (adminId: number) => {
  const subscription = await ActiveSubscription.findOne({
    where: { active_subscription_admin: adminId },
    attributes: [
      "active_subscription_id",
      "active_subscription_tier",
      "active_subscription_is_active",
      "active_subscription_started_at",
      "active_subscription_expires_at",
    ],
  });
  if (!subscription) return null;

  const tierId = Number(subscription.getDataValue("active_subscription_tier"));
  const expiresAt = subscription.getDataValue(
    "active_subscription_expires_at",
  );
  const isExpired = isSubscriptionExpired(expiresAt);
  const effectiveTierId = isExpired ? 0 : tierId;
  const tier = await SubTier.findByPk(effectiveTierId);
  if (!tier) return null;

  const barbershops = await Barbershop.findAll({
    where: { barbershop_admin: adminId },
    attributes: ["barbershop_id", "barbershop_name"],
    order: [["barbershop_id", "ASC"]],
  });

  const barbershopUsage = await Promise.all(
    barbershops.map(async (barbershop) => {
      const barbershopId = barbershop.getDataValue("barbershop_id") as number;
      const [employees, services, photos, videos] = await Promise.all([
        Employee.count({
          where: {
            employee_barbershop: barbershopId,
            employee_is_active: true,
          },
        }),
        ServiceByBarbershop.count({
          where: { sxb_barbershop: barbershopId, sxb_is_active: true },
        }),
        BarbershopGallery.count({
          where: {
            gallery_barbershop: barbershopId,
            gallery_media_type: "photo",
          },
        }),
        BarbershopGallery.count({
          where: {
            gallery_barbershop: barbershopId,
            gallery_media_type: "video",
          },
        }),
      ]);

      return {
        id: barbershopId,
        name: barbershop.getDataValue("barbershop_name") as string,
        employees: {
          current: employees,
          limit: tier.getDataValue("sub_tier_max_employees") as number,
        },
        services: {
          current: services,
          limit: tier.getDataValue("sub_tier_max_services") as number,
        },
        galleryPhotos: {
          current: photos,
          limit: tier.getDataValue("sub_tier_max_gallery_photos") as number,
        },
        galleryVideos: {
          current: videos,
          limit: tier.getDataValue("sub_tier_max_gallery_videos") as number,
        },
      };
    }),
  );

  const barbershopCount = await Barbershop.count({
    where: { barbershop_admin: adminId },
  });

  return {
    subscription: {
      id: subscription.getDataValue("active_subscription_id") as number,
      state: isExpired
        ? "expired"
        : subscription.getDataValue("active_subscription_is_active")
          ? "active"
          : "inactive",
      startedAt: subscription.getDataValue("active_subscription_started_at"),
      expiresAt: expiresAt ?? null,
      tier: tier.get() as SubTierAttributes,
    },
    usage: {
      barbershops: {
        current: barbershopCount,
        limit: tier.getDataValue("sub_tier_max_barbershops") as number,
      },
      byBarbershop: barbershopUsage,
    },
  };
};

export const findBusinessSubscriptionHistory = async (adminId: number) =>
  SubscriptionHistory.findAll({
    where: { subscription_history_admin: adminId },
    attributes: [
      "subscription_history_id",
      "subscription_history_action",
      "subscription_history_started_at",
      "subscription_history_expires_at",
      "subscription_history_actor",
      "subscription_history_reason",
      "subscription_history_created_at",
    ],
    include: [
      {
        model: SubTier,
        as: "SubTier",
        attributes: [
          "sub_tier_id",
          "sub_tier_name",
          "sub_tier_price",
        ],
        required: true,
      },
    ],
    order: [
      ["subscription_history_created_at", "DESC"],
      ["subscription_history_id", "DESC"],
    ],
  });

export const findBusinessPlanTiers = async () =>
  SubTier.findAll({
    attributes: [
      "sub_tier_id",
      "sub_tier_name",
      "sub_tier_price",
      "sub_tier_max_barbershops",
      "sub_tier_max_gallery_photos",
      "sub_tier_max_gallery_videos",
      "sub_tier_gallery_video_max_seconds",
      "sub_tier_max_employees",
      "sub_tier_max_services",
      "sub_tier_cover_video_allowed",
      "sub_tier_cover_video_max_seconds",
    ],
    order: [["sub_tier_id", "ASC"]],
  });

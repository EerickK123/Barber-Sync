import Dayjs from "../../../../global/lib/dayjs";
import { throwErrorHelper } from "../../../../global/helpers";
import { SubTierAttributes } from "../../../../global/db/model/tables/sub_tier/types/sub_tier.types";
import {
  findAdminIdByUserUuid,
  findBusinessPlanTiers,
  findBusinessSubscription,
  findBusinessSubscriptionHistory,
} from "./get_business_subscription.model";

const serializeDate = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  if (value instanceof Date || typeof value === "string") {
    return Dayjs.utc(value).toISOString();
  }
  return throwErrorHelper("ERROR.SUBSCRIPTION.INVALID_DATE", 500);
};

const mapTier = (tier: SubTierAttributes) => ({
  id: tier.sub_tier_id,
  name: tier.sub_tier_name,
  price: Number(tier.sub_tier_price),
  limits: {
    barbershops: tier.sub_tier_max_barbershops,
    employees: tier.sub_tier_max_employees,
    services: tier.sub_tier_max_services,
    galleryPhotos: tier.sub_tier_max_gallery_photos,
    galleryVideos: tier.sub_tier_max_gallery_videos,
  },
  video: {
    galleryMaxSeconds: tier.sub_tier_gallery_video_max_seconds,
    coverAllowed: tier.sub_tier_cover_video_allowed,
    coverMaxSeconds: tier.sub_tier_cover_video_max_seconds,
  },
});

export const getBusinessSubscription = async (userUuid: string) => {
  const adminId = await findAdminIdByUserUuid(userUuid);
  if (adminId === null) {
    return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
  }

  const result = await findBusinessSubscription(adminId);
  if (!result) {
    return throwErrorHelper("ERROR.SUBSCRIPTION.NOT_ACTIVE", 404);
  }

  return {
    ...result,
    subscription: {
      ...result.subscription,
      tier: mapTier(result.subscription.tier),
      startedAt: serializeDate(result.subscription.startedAt),
      expiresAt: serializeDate(result.subscription.expiresAt),
    },
  };
};

export const getBusinessSubscriptionHistory = async (userUuid: string) => {
  const adminId = await findAdminIdByUserUuid(userUuid);
  if (adminId === null) {
    return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
  }

  const history = await findBusinessSubscriptionHistory(adminId);
  return history.map((record) => {
    const tier = record.get("SubTier") as {
      getDataValue: (key: string) => unknown;
    };
    return {
      id: record.getDataValue("subscription_history_id") as number,
      action: record.getDataValue("subscription_history_action") as string,
      startedAt: serializeDate(
        record.getDataValue("subscription_history_started_at"),
      ),
      expiresAt: serializeDate(
        record.getDataValue("subscription_history_expires_at"),
      ),
      actorUuid:
        (record.getDataValue("subscription_history_actor") as string | null) ??
        null,
      reason:
        (record.getDataValue("subscription_history_reason") as string | null) ??
        null,
      createdAt: serializeDate(
        record.getDataValue("subscription_history_created_at"),
      ),
      tier: {
        id: tier.getDataValue("sub_tier_id"),
        name: tier.getDataValue("sub_tier_name"),
        price: Number(tier.getDataValue("sub_tier_price")),
      },
    };
  });
};

export const getBusinessPlanTiersService = async () => {
  const tiers = await findBusinessPlanTiers();
  return tiers.map((tier) => mapTier(tier.get() as SubTierAttributes));
};

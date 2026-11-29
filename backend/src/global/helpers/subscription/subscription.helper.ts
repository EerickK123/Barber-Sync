import { Transaction } from "sequelize";
import { ActiveSubscription } from "../../db/model/tables/active_subscription/active_subscription.model";
import { Barbershop } from "../../db/model/tables/barbershop/barbershop.model";
import { BarbershopGallery } from "../../db/model/tables/barbershop_gallery/gallery.model";
import { Employee } from "../../db/model/tables/employees/employees.model";
import { ServiceByBarbershop } from "../../db/model/tables/services_by_barbershop/sxb.model";
import { SubTier } from "../../db/model/tables/sub_tier/sub_tier.model";
import { SubTierAttributes } from "../../db/model/tables/sub_tier/types/sub_tier.types";
import { throwErrorHelper } from "../error/error.helper";

export type SubscriptionFeature =
  | "barbershops"
  | "employees"
  | "services"
  | "galleryPhotos"
  | "galleryVideos"
  | "coverVideo";

export interface SubscriptionScope {
  adminId: number;
  barbershopId?: number;
}

export interface SubscriptionFeatureOptions {
  transaction?: Transaction;
  requestedCount?: number;
  verifiedDurationSeconds?: number;
  skipVideoDurationValidation?: boolean;
}

const FEATURE_LIMITS: Record<
  Exclude<SubscriptionFeature, "coverVideo">,
  keyof SubTierAttributes
> = {
  barbershops: "sub_tier_max_barbershops",
  employees: "sub_tier_max_employees",
  services: "sub_tier_max_services",
  galleryPhotos: "sub_tier_max_gallery_photos",
  galleryVideos: "sub_tier_max_gallery_videos",
};

export const assertSubscriptionFeature = async (
  scope: SubscriptionScope,
  feature: SubscriptionFeature,
  options: SubscriptionFeatureOptions = {},
): Promise<SubTierAttributes> => {
  const requestedCount = options.requestedCount ?? 1;
  const transaction = options.transaction;
  if (!Number.isInteger(requestedCount) || requestedCount < 1) {
    return throwErrorHelper("ERROR.SUBSCRIPTION.INVALID_REQUESTED_COUNT", 400);
  }

  const subscription = await ActiveSubscription.findOne({
    where: {
      active_subscription_admin: scope.adminId,
      active_subscription_is_active: true,
    },
    include: [
      {
        model: SubTier,
        as: "SubTier",
        required: true,
      },
    ],
    ...(transaction
      ? { transaction, lock: transaction.LOCK.UPDATE }
      : {}),
  });
  const tier = subscription?.get("SubTier") as
    | SubTierAttributes
    | undefined;

  if (!subscription || !tier) {
    return throwErrorHelper("ERROR.SUBSCRIPTION.NOT_ACTIVE", 403);
  }

  if (feature === "coverVideo" && !tier.sub_tier_cover_video_allowed) {
    return throwErrorHelper("ERROR.SUBSCRIPTION.FEATURE_NOT_INCLUDED", 403);
  }

  const validateVideoDuration =
    feature === "coverVideo" ||
    (feature === "galleryVideos" && !options.skipVideoDurationValidation);

  if (validateVideoDuration) {
    const verifiedDurationSeconds = options.verifiedDurationSeconds;
    if (
      verifiedDurationSeconds === undefined ||
      !Number.isFinite(verifiedDurationSeconds) ||
      verifiedDurationSeconds <= 0
    ) {
      return throwErrorHelper("ERROR.SUBSCRIPTION.VIDEO_METADATA_REQUIRED", 400);
    }

    const maxDuration =
      feature === "coverVideo"
        ? tier.sub_tier_cover_video_max_seconds
        : tier.sub_tier_gallery_video_max_seconds;
    if (verifiedDurationSeconds > maxDuration) {
      return throwErrorHelper(
        "ERROR.SUBSCRIPTION.VIDEO_DURATION_LIMIT_EXCEEDED",
        403,
      );
    }
  }

  if (feature === "coverVideo") {
    return tier;
  }

  if (feature !== "barbershops" && scope.barbershopId === undefined) {
    return throwErrorHelper("ERROR.SUBSCRIPTION.INVALID_SCOPE", 500);
  }

  const currentCount = await getCurrentCount(
    feature,
    scope,
    transaction,
  );
  const limit = Number(tier[FEATURE_LIMITS[feature]]);

  if (currentCount + requestedCount > limit) {
    return throwErrorHelper("ERROR.SUBSCRIPTION.LIMIT_REACHED", 403);
  }

  return tier;
};

const getCurrentCount = async (
  feature: Exclude<SubscriptionFeature, "coverVideo">,
  scope: SubscriptionScope,
  transaction?: Transaction,
): Promise<number> => {
  const transactionOption = transaction ? { transaction } : {};

  switch (feature) {
    case "barbershops":
      return Barbershop.count({
        where: { barbershop_admin: scope.adminId },
        ...transactionOption,
      });
    case "employees":
      return Employee.count({
        where: {
          employee_barbershop: scope.barbershopId,
          employee_is_active: true,
        },
        ...transactionOption,
      });
    case "services":
      return ServiceByBarbershop.count({
        where: { sxb_barbershop: scope.barbershopId },
        ...transactionOption,
      });
    case "galleryPhotos":
      return BarbershopGallery.count({
        where: {
          gallery_barbershop: scope.barbershopId,
          gallery_media_type: "photo",
        },
        ...transactionOption,
      });
    case "galleryVideos":
      return BarbershopGallery.count({
        where: {
          gallery_barbershop: scope.barbershopId,
          gallery_media_type: "video",
        },
        ...transactionOption,
      });
  }
};

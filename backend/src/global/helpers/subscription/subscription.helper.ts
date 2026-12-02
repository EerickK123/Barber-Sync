import type {
  Model,
  ModelStatic,
  Transaction,
  WhereOptions,
} from "sequelize";
import { ActiveSubscription } from "../../db/model/tables/active_subscription/active_subscription.model";
import { Barbershop } from "../../db/model/tables/barbershop/barbershop.model";
import { BarbershopGallery } from "../../db/model/tables/barbershop_gallery/gallery.model";
import { Employee } from "../../db/model/tables/employees/employees.model";
import { ServiceByBarbershop } from "../../db/model/tables/services_by_barbershop/sxb.model";
import { SubTier } from "../../db/model/tables/sub_tier/sub_tier.model";
import { SubTierAttributes } from "../../db/model/tables/sub_tier/types/sub_tier.types";
import { throwErrorHelper } from "../error/error.helper";
import Dayjs from "../../lib/dayjs";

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
  replacingExistingResource?: boolean;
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
    ...(transaction
      ? { transaction, lock: transaction.LOCK.UPDATE }
      : {}),
  });
  const storedTierId = subscription?.getDataValue(
    "active_subscription_tier",
  ) as number | undefined;
  const tierId =
    subscription &&
    isSubscriptionExpired(
      subscription.getDataValue("active_subscription_expires_at"),
    )
      ? 0
      : storedTierId;
  const tierRow =
    tierId === undefined
      ? null
      : await SubTier.findByPk(
          tierId,
          transaction ? { transaction } : {},
        );
  const tier = tierRow?.get() as SubTierAttributes | undefined;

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

  const resourcesToAdd = options.replacingExistingResource
    ? 0
    : requestedCount;
  if (currentCount + resourcesToAdd > limit) {
    return throwErrorHelper("ERROR.SUBSCRIPTION.LIMIT_REACHED", 403);
  }

  return tier;
};

export const assertBarbershopReservable = async (
  adminId: number,
  barbershopIsActive: boolean,
  transaction: Transaction,
): Promise<void> => {
  if (!barbershopIsActive) {
    return throwErrorHelper("ERROR.BARBERSHOP.NOT_ACTIVE", 403);
  }

  const subscription = await ActiveSubscription.findOne({
    where: {
      active_subscription_admin: adminId,
      active_subscription_is_active: true,
    },
    transaction,
    lock: transaction.LOCK.SHARE,
  });

  if (!subscription) {
    return throwErrorHelper("ERROR.SUBSCRIPTION.NOT_ACTIVE", 403);
  }

  const expiresAt = subscription.getDataValue(
    "active_subscription_expires_at",
  );
  const tierId = isSubscriptionExpired(expiresAt)
    ? 0
    : Number(subscription.getDataValue("active_subscription_tier"));
  if (tierId <= 0) {
    return throwErrorHelper("ERROR.SUBSCRIPTION.PAID_PLAN_REQUIRED", 403);
  }

  const tier = await SubTier.findByPk(tierId, { transaction });
  if (!tier) {
    return throwErrorHelper("ERROR.SUBSCRIPTION.NOT_ACTIVE", 403);
  }
};

export const isSubscriptionExpired = (
  expiresAt: unknown,
  now = Dayjs.utc(),
): boolean => {
  if (expiresAt === null || expiresAt === undefined) return false;
  if (!(expiresAt instanceof Date) && typeof expiresAt !== "string") {
    return throwErrorHelper("ERROR.SUBSCRIPTION.INVALID_DATE", 500);
  }
  return !Dayjs.utc(expiresAt).isAfter(now);
};

const getCurrentCount = async (
  feature: Exclude<SubscriptionFeature, "coverVideo">,
  scope: SubscriptionScope,
  transaction?: Transaction,
): Promise<number> => {
  switch (feature) {
    case "barbershops":
      return countRows(
        Barbershop,
        "barbershop_id",
        { barbershop_admin: scope.adminId },
        transaction,
      );
    case "employees":
      return countRows(
        Employee,
        "employee_id",
        {
          employee_barbershop: scope.barbershopId,
          employee_is_active: true,
        },
        transaction,
      );
    case "services":
      return countRows(
        ServiceByBarbershop,
        "sxb_id",
        { sxb_barbershop: scope.barbershopId, sxb_is_active: true },
        transaction,
      );
    case "galleryPhotos":
      return countRows(
        BarbershopGallery,
        "gallery_id",
        {
          gallery_barbershop: scope.barbershopId,
          gallery_media_type: "photo",
        },
        transaction,
      );
    case "galleryVideos":
      return countRows(
        BarbershopGallery,
        "gallery_id",
        {
          gallery_barbershop: scope.barbershopId,
          gallery_media_type: "video",
        },
        transaction,
      );
  }
};

const countRows = async <T extends Model>(
  model: ModelStatic<T>,
  primaryKey: string,
  where: WhereOptions<T["_attributes"]>,
  transaction?: Transaction,
): Promise<number> => {
  if (!transaction) {
    return model.count({ where });
  }

  const rows = await model.findAll({
    attributes: [primaryKey],
    where,
    transaction,
    lock: transaction.LOCK.SHARE,
  });

  return rows.length;
};

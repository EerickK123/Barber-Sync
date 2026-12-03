import { ActiveSubscription, Admin } from "../../../../global/db/model";
import { Transaction } from "sequelize";

export const insertAdmin = async (
  userUuid: string,
  adminPhoneAlt?: string | null,
  transaction?: Transaction,
) => {
  return await Admin.create(
    {
      admin_user: userUuid,
      admin_phone_alt: adminPhoneAlt ?? null,
    },
    { transaction },
  );
};

export const createInitialSubscription = async (
  adminId: number,
  transaction: Transaction,
) =>
  ActiveSubscription.create(
    {
      active_subscription_admin: adminId,
      active_subscription_tier: 0,
      active_subscription_is_active: true,
    },
    { transaction },
  );
import { Op, Transaction } from "sequelize";
import { db_pool } from "../../../db/config/db-config";
import { ActiveSubscription, SubscriptionHistory } from "../../../db/model";
import Dayjs from "../../../lib/dayjs";

export const expireSubscriptionsTask = async (): Promise<void> => {
  const transaction = await db_pool.transaction();
  try {
    const now = Dayjs.utc();
    const expiredSubscriptions = await ActiveSubscription.findAll({
      where: {
        active_subscription_is_active: true,
        active_subscription_tier: { [Op.gt]: 0 },
        active_subscription_expires_at: { [Op.lte]: now.toDate() },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    for (const subscription of expiredSubscriptions) {
      await SubscriptionHistory.create(
        {
          subscription_history_admin: subscription.getDataValue(
            "active_subscription_admin",
          ) as number,
          subscription_history_tier: subscription.getDataValue(
            "active_subscription_tier",
          ) as number,
          subscription_history_action: "expired",
          subscription_history_started_at: subscription.getDataValue(
            "active_subscription_started_at",
          ) as Date,
          subscription_history_expires_at: subscription.getDataValue(
            "active_subscription_expires_at",
          ) as Date,
          subscription_history_actor: null,
          subscription_history_reason:
            "Paid term expired; reverted to free onboarding tier",
        },
        { transaction },
      );

      await subscription.update(
        {
          active_subscription_tier: 0,
          active_subscription_started_at: now.toDate(),
          active_subscription_expires_at: null,
        },
        { transaction },
      );
    }

    await transaction.commit();
    if (expiredSubscriptions.length > 0) {
      console.log(
        `[CRON] ${expiredSubscriptions.length} suscripciones vencidas pasaron al plan gratuito.`,
      );
    }
  } catch (error) {
    await rollbackTransaction(transaction);
    throw error;
  }
};

const rollbackTransaction = async (
  transaction: Transaction,
): Promise<void> => {
  try {
    await transaction.rollback();
  } catch (rollbackError) {
    console.error(
      "[CRON] No se pudo revertir la transición de suscripciones vencidas:",
      rollbackError,
    );
  }
};

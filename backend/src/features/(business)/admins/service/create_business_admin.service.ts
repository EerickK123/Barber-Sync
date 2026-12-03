import {
  createUserDTO,
  createUserService,
} from "../../../(global)/users";
import { authService } from "../../../(global)/sessions/login/service/auth.service";
import { authDTO } from "../../../(global)/sessions/login/types/auth.types";
import { throwErrorHelper } from "../../../../global/helpers";
import { AppOrigin, UserRole } from "../../../../global/types/global-types";
import {
  createInitialSubscription,
  insertAdmin,
} from "../model/create_business_admin.model";
import { createAdminDTO } from "../types/create_business_admin.types";
import { v4 as uuidv4 } from "uuid";
import { db_pool } from "../../../../global/db/config/db-config";
import { SubscriptionHistory } from "../../../../global/db/model";

export const createAdminService = async (
  createAdminData: createAdminDTO,
  origin: AppOrigin,
  device: string,
  file?: Express.Multer.File,
) => {
  const {
    user_email,
    user_password,
    user_lastname,
    user_name,
    user_phone,
    admin_phone_alt,
  } = createAdminData;

  const insertData = {
    uuid: uuidv4(),
    user_role: UserRole.BusinessAdmin,
    user_email,
    user_password,
    user_lastname,
    user_name,
    user_phone,
  } as createUserDTO;

  const transaction = await db_pool.transaction();
  try {
    const newUser = await createUserService(insertData, file, transaction);
    const userUuid = newUser.getDataValue("uuid");

    if (!userUuid) {
      throwErrorHelper("ERROR.ADMIN.USER_UUID_NOT_FOUND", 500);
    }

    const admin = await insertAdmin(userUuid, admin_phone_alt, transaction);
    const adminId = admin.getDataValue("admin_id") as number;
    const subscription = await createInitialSubscription(adminId, transaction);
    await SubscriptionHistory.create(
      {
        subscription_history_admin: adminId,
        subscription_history_tier: 0,
        subscription_history_action: "created",
        subscription_history_started_at: subscription.getDataValue(
          "active_subscription_started_at",
        ) as Date,
        subscription_history_expires_at: null,
        subscription_history_actor: userUuid,
        subscription_history_reason: "Free onboarding plan assigned at registration",
      },
      { transaction },
    );
    await transaction.commit();
  } catch (error) {
    try {
      await transaction.rollback();
    } catch (rollbackError) {
      console.error("No se pudo revertir el registro del admin:", rollbackError);
    }
    throw error;
  }

  const credentials: authDTO = {
    email: user_email,
    password: user_password,
  };

  return await authService(credentials, origin, device);
};
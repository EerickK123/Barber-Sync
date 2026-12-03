import { Transaction } from "sequelize";
import { db_pool } from "../../../../../global/db/config/db-config";
import { throwErrorHelper } from "../../../../../global/helpers";
import { assertSubscriptionFeature } from "../../../../../global/helpers/subscription/subscription.helper";
import {
  findAdminIdByUserUuid,
  findOwnedBarbershop,
  insertBarbershopService,
} from "../model/create_barbershop_service.model";
import {
  CreateBarbershopServiceDTO,
  CreatedBarbershopService,
} from "../types/create_barbershop_service.types";

export const createBarbershopService = async (
  userUuid: string,
  barbershopId: number,
  data: CreateBarbershopServiceDTO,
): Promise<CreatedBarbershopService> => {
  const transaction = await db_pool.transaction();
  try {
    const adminId = await findAdminIdByUserUuid(userUuid, transaction);
    if (adminId === null) {
      return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
    }

    const ownsBarbershop = await findOwnedBarbershop(
      barbershopId,
      adminId,
      transaction,
    );
    if (!ownsBarbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    await assertSubscriptionFeature(
      { adminId, barbershopId },
      "services",
      { transaction },
    );

    const stillOwnsBarbershop = await findOwnedBarbershop(
      barbershopId,
      adminId,
      transaction,
      true,
    );
    if (!stillOwnsBarbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const record = await insertBarbershopService(
      {
        sxb_barbershop: barbershopId,
        sxb_service_name: data.service_name,
        sxb_service_icon: data.service_icon,
        sxb_service_duration: data.service_duration,
        sxb_price: data.price,
        sxb_is_active: true,
      },
      transaction,
    );

    const service: CreatedBarbershopService = {
      id: record.getDataValue("sxb_id") as number,
      name: data.service_name,
      duration: data.service_duration,
      price: data.price,
      icon: data.service_icon,
      isActive: true,
    };

    await transaction.commit();
    return service;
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
      "No se pudo revertir la creación del servicio de barbería:",
      rollbackError,
    );
  }
};

import { Transaction } from "sequelize";
import { db_pool } from "../../../../global/db/config/db-config";
import { throwErrorHelper } from "../../../../global/helpers";
import { assertSubscriptionFeature } from "../../../../global/helpers/subscription/subscription.helper";
import {
  findAdminIdByUserUuid,
  findBarbershopService,
  findBarbershopServices,
  ownsBarbershop,
  serviceHasReservations,
} from "./manage_barbershop_services.model";

export interface UpdateBarbershopServiceData {
  service_name?: string;
  service_duration?: string;
  price?: number;
  service_icon?: string | null;
}

const mapService = (record: Awaited<ReturnType<typeof findBarbershopServices>>[number]) => ({
  id: record.getDataValue("sxb_id") as number,
  name: record.getDataValue("sxb_service_name") as string,
  duration: record.getDataValue("sxb_service_duration") as string,
  price: Number(record.getDataValue("sxb_price")),
  icon: (record.getDataValue("sxb_service_icon") as string | null) ?? null,
  isActive: record.getDataValue("sxb_is_active") as boolean,
});

export const getBarbershopServices = async (
  userUuid: string,
  barbershopId: number,
  includeInactive: boolean,
) => {
  const adminId = await findAdminIdByUserUuid(userUuid);
  if (adminId === null) {
    return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
  }
  if (!(await ownsBarbershop(barbershopId, adminId))) {
    return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
  }

  const services = await findBarbershopServices(
    barbershopId,
    includeInactive,
  );
  return services.map(mapService);
};

export const updateBarbershopService = async (
  userUuid: string,
  barbershopId: number,
  serviceId: number,
  data: UpdateBarbershopServiceData,
) => {
  const transaction = await db_pool.transaction();
  try {
    const adminId = await findAdminIdByUserUuid(userUuid, transaction);
    if (adminId === null) {
      return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
    }
    if (!(await ownsBarbershop(barbershopId, adminId, transaction))) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const service = await findBarbershopService(
      barbershopId,
      serviceId,
      transaction,
      true,
    );
    if (!service) {
      return throwErrorHelper("ERROR.SERVICE.NOT_FOUND", 404);
    }

    const changes: Record<string, unknown> = {};
    if (data.service_name !== undefined) {
      changes.sxb_service_name = data.service_name;
    }
    if (data.service_duration !== undefined) {
      changes.sxb_service_duration = data.service_duration;
    }
    if (data.price !== undefined) {
      changes.sxb_price = data.price;
    }
    if (data.service_icon !== undefined) {
      changes.sxb_service_icon = data.service_icon;
    }

    const hasSemanticChange =
      (data.service_name !== undefined &&
        data.service_name !== service.getDataValue("sxb_service_name")) ||
      (data.service_duration !== undefined &&
        data.service_duration !==
          service.getDataValue("sxb_service_duration")) ||
      (data.price !== undefined &&
        data.price !== Number(service.getDataValue("sxb_price"))) ||
      (data.service_icon !== undefined &&
        data.service_icon !== service.getDataValue("sxb_service_icon"));

    if (
      hasSemanticChange &&
      (await serviceHasReservations(serviceId, transaction))
    ) {
      return throwErrorHelper("ERROR.SERVICE.HAS_RESERVATIONS", 409);
    }

    if (Object.keys(changes).length > 0) {
      await service.update(changes, { transaction });
    }

    const result = {
      id: service.getDataValue("sxb_id") as number,
      name: service.getDataValue("sxb_service_name") as string,
      duration: service.getDataValue("sxb_service_duration") as string,
      price: Number(service.getDataValue("sxb_price")),
      icon: (service.getDataValue("sxb_service_icon") as string | null) ?? null,
      isActive: service.getDataValue("sxb_is_active") as boolean,
    };
    await transaction.commit();
    return result;
  } catch (error) {
    await rollbackTransaction(transaction);
    throw error;
  }
};

export const deactivateBarbershopService = async (
  userUuid: string,
  barbershopId: number,
  serviceId: number,
) =>
  setBarbershopServiceActive(
    userUuid,
    barbershopId,
    serviceId,
    false,
  );

export const activateBarbershopService = async (
  userUuid: string,
  barbershopId: number,
  serviceId: number,
) =>
  setBarbershopServiceActive(
    userUuid,
    barbershopId,
    serviceId,
    true,
  );

const setBarbershopServiceActive = async (
  userUuid: string,
  barbershopId: number,
  serviceId: number,
  isActive: boolean,
) => {
  const transaction = await db_pool.transaction();
  try {
    const adminId = await findAdminIdByUserUuid(userUuid, transaction);
    if (adminId === null) {
      return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
    }
    if (!(await ownsBarbershop(barbershopId, adminId, transaction))) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const service = await findBarbershopService(
      barbershopId,
      serviceId,
      transaction,
      true,
    );
    if (!service) {
      return throwErrorHelper("ERROR.SERVICE.NOT_FOUND", 404);
    }

    const wasActive = service.getDataValue("sxb_is_active") as boolean;
    if (isActive && !wasActive) {
      await assertSubscriptionFeature(
        { adminId, barbershopId },
        "services",
        { transaction },
      );
    }
    if (wasActive !== isActive) {
      await service.update({ sxb_is_active: isActive }, { transaction });
    }

    const result = {
      id: service.getDataValue("sxb_id") as number,
      name: service.getDataValue("sxb_service_name") as string,
      duration: service.getDataValue("sxb_service_duration") as string,
      price: Number(service.getDataValue("sxb_price")),
      icon: (service.getDataValue("sxb_service_icon") as string | null) ?? null,
      isActive,
    };
    await transaction.commit();
    return result;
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
      "No se pudo revertir la gestión del servicio de barbería:",
      rollbackError,
    );
  }
};

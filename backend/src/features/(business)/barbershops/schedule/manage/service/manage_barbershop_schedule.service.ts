import { Transaction } from "sequelize";
import { db_pool } from "../../../../../../global/db/config/db-config";
import { throwErrorHelper } from "../../../../../../global/helpers";
import { ScheduleAttributes } from "../../../../../../global/db/model/tables/schedule/types/schedule.types";
import {
  BarbershopScheduleEntry,
  PersistedBarbershopScheduleEntry,
} from "../types/manage_barbershop_schedule.types";
import {
  findAdminIdByUserUuid,
  findBarbershopSchedule,
  findOwnedBarbershop,
  replaceBarbershopSchedule,
} from "../model/manage_barbershop_schedule.model";

export const getBarbershopScheduleService = async (
  userUuid: string,
  barbershopId: number,
): Promise<BarbershopScheduleEntry[]> => {
  const adminId = await findAdminIdByUserUuid(userUuid);
  if (adminId === null) {
    return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
  }

  const barbershop = await findOwnedBarbershop(barbershopId, adminId);
  if (!barbershop) {
    return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
  }

  const schedule = await findBarbershopSchedule(barbershopId);
  return schedule.map((entry) => mapScheduleEntry(entry.get()));
};

export const saveBarbershopScheduleService = async (
  userUuid: string,
  barbershopId: number,
  entries: BarbershopScheduleEntry[],
): Promise<BarbershopScheduleEntry[]> => {
  const transaction = await db_pool.transaction();
  try {
    const adminId = await findAdminIdByUserUuid(userUuid, transaction);
    if (adminId === null) {
      return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
    }

    const barbershop = await findOwnedBarbershop(
      barbershopId,
      adminId,
      transaction,
      transaction.LOCK.UPDATE,
    );
    if (!barbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const persistedEntries = entries.map((entry) => ({
      schedule_day_of_week: entry.day_of_week,
      schedule_open_time: `${entry.open_time}:00`,
      schedule_close_time: `${entry.close_time}:00`,
    }));

    await replaceBarbershopSchedule(
      barbershopId,
      persistedEntries,
      transaction,
    );

    await transaction.commit();
    return persistedEntries.map(mapScheduleEntry);
  } catch (error) {
    await rollbackTransaction(transaction);
    throw error;
  }
};

const mapScheduleEntry = (
  entry: Pick<
    ScheduleAttributes | PersistedBarbershopScheduleEntry,
    "schedule_day_of_week" | "schedule_open_time" | "schedule_close_time"
  >,
): BarbershopScheduleEntry => {
  return {
    day_of_week: Number(entry.schedule_day_of_week),
    open_time: String(entry.schedule_open_time).slice(0, 5),
    close_time: String(entry.schedule_close_time).slice(0, 5),
  };
};

const rollbackTransaction = async (
  transaction: Transaction,
): Promise<void> => {
  try {
    await transaction.rollback();
  } catch (rollbackError) {
    console.error(
      "No se pudo revertir la actualizacion del horario de barberia:",
      rollbackError,
    );
  }
};

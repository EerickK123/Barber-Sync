import { Transaction } from "sequelize";
import { Admin, Barbershop, Schedule } from "../../../../../../global/db/model";

export const findAdminIdByUserUuid = async (
  userUuid: string,
  transaction?: Transaction,
): Promise<number | null> => {
  const admin = await Admin.findOne({
    where: { admin_user: userUuid },
    attributes: ["admin_id"],
    ...(transaction ? { transaction } : {}),
  });

  return admin ? (admin.getDataValue("admin_id") as number) : null;
};

export const findOwnedBarbershop = async (
  barbershopId: number,
  adminId: number,
  transaction?: Transaction,
  lock?: Transaction["LOCK"][keyof Transaction["LOCK"]],
) => {
  return Barbershop.findOne({
    where: {
      barbershop_id: barbershopId,
      barbershop_admin: adminId,
    },
    attributes: ["barbershop_id"],
    ...(transaction ? { transaction } : {}),
    ...(transaction && lock ? { lock } : {}),
  });
};

export const findBarbershopSchedule = async (
  barbershopId: number,
  transaction?: Transaction,
) => {
  return Schedule.findAll({
    attributes: [
      "schedule_day_of_week",
      "schedule_open_time",
      "schedule_close_time",
    ],
    where: { schedule_barbershop: barbershopId },
    order: [["schedule_day_of_week", "ASC"]],
    ...(transaction ? { transaction } : {}),
  });
};

export const replaceBarbershopSchedule = async (
  barbershopId: number,
  schedule: Array<{
    schedule_day_of_week: number;
    schedule_open_time: string;
    schedule_close_time: string;
  }>,
  transaction: Transaction,
): Promise<void> => {
  await Schedule.destroy({
    where: { schedule_barbershop: barbershopId },
    transaction,
  });

  if (schedule.length > 0) {
    await Schedule.bulkCreate(
      schedule.map((entry) => ({
        schedule_barbershop: barbershopId,
        ...entry,
      })),
      { transaction },
    );
  }
};

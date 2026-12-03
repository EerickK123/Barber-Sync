import { Transaction } from "sequelize";
import {
  Admin,
  Barbershop,
  Reservation,
  ServiceByBarbershop,
} from "../../../../global/db/model";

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

export const ownsBarbershop = async (
  barbershopId: number,
  adminId: number,
  transaction?: Transaction,
): Promise<boolean> => {
  const barbershop = await Barbershop.findOne({
    where: {
      barbershop_id: barbershopId,
      barbershop_admin: adminId,
    },
    attributes: ["barbershop_id"],
    ...(transaction ? { transaction } : {}),
  });
  return Boolean(barbershop);
};

export const findBarbershopServices = async (
  barbershopId: number,
  includeInactive: boolean,
) =>
  ServiceByBarbershop.findAll({
    where: {
      sxb_barbershop: barbershopId,
      ...(!includeInactive ? { sxb_is_active: true } : {}),
    },
    attributes: [
      "sxb_id",
      "sxb_service_name",
      "sxb_service_icon",
      "sxb_service_duration",
      "sxb_price",
      "sxb_is_active",
    ],
    order: [["sxb_id", "ASC"]],
  });

export const findBarbershopService = async (
  barbershopId: number,
  serviceId: number,
  transaction: Transaction,
  lock = false,
) =>
  ServiceByBarbershop.findOne({
    where: {
      sxb_id: serviceId,
      sxb_barbershop: barbershopId,
    },
    transaction,
    ...(lock ? { lock: transaction.LOCK.UPDATE } : {}),
  });

export const serviceHasReservations = async (
  serviceId: number,
  transaction: Transaction,
): Promise<boolean> => {
  const reservation = await Reservation.findOne({
    where: { reservation_service: serviceId },
    attributes: ["reservation_id"],
    transaction,
    lock: transaction.LOCK.SHARE,
  });
  return Boolean(reservation);
};

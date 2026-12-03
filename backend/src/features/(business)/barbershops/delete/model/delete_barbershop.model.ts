import { Transaction } from "sequelize";
import {
  Admin,
  Barbershop,
  Employee,
  ServiceByBarbershop,
} from "../../../../../global/db/model";

export const findAdminIdByUserUuid = async (
  userUuid: string,
  transaction: Transaction,
): Promise<number | null> => {
  const admin = await Admin.findOne({
    where: { admin_user: userUuid },
    attributes: ["admin_id"],
    transaction,
  });

  return admin ? (admin.getDataValue("admin_id") as number) : null;
};

export const findOwnedBarbershopForUpdate = async (
  barbershopId: number,
  adminId: number,
  transaction: Transaction,
) =>
  Barbershop.findOne({
    where: {
      barbershop_id: barbershopId,
      barbershop_admin: adminId,
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

export const countActiveEmployees = (
  barbershopId: number,
  transaction: Transaction,
): Promise<number> =>
  Employee.count({
    where: {
      employee_barbershop: barbershopId,
      employee_is_active: true,
    },
    transaction,
  });

export const countActiveServices = (
  barbershopId: number,
  transaction: Transaction,
): Promise<number> =>
  ServiceByBarbershop.count({
    where: {
      sxb_barbershop: barbershopId,
      sxb_is_active: true,
    },
    transaction,
  });

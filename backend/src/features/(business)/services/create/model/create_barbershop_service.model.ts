import { Transaction } from "sequelize";
import {
  Admin,
  Barbershop,
  ServiceByBarbershop,
} from "../../../../../global/db/model";
import { ServiceByBarbershopAttributes } from "../../../../../global/db/model/tables/services_by_barbershop/types/sxb.types";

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

export const findOwnedBarbershop = async (
  barbershopId: number,
  adminId: number,
  transaction: Transaction,
  lock = false,
): Promise<boolean> => {
  const barbershop = await Barbershop.findOne({
    where: {
      barbershop_id: barbershopId,
      barbershop_admin: adminId,
    },
    attributes: ["barbershop_id"],
    transaction,
    ...(lock ? { lock: transaction.LOCK.UPDATE } : {}),
  });

  return Boolean(barbershop);
};

export const insertBarbershopService = async (
  data: ServiceByBarbershopAttributes,
  transaction: Transaction,
) => ServiceByBarbershop.create(data, { transaction });

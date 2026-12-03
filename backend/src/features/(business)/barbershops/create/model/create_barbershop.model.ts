import { Admin, Barbershop } from "../../../../../global/db/model";
import { Transaction } from "sequelize";
import { BarbershopAttributes } from "../../../../../global/db/model/tables/barbershop/types/barbershop.types";

export const findAdminIdByUserUuid = async (
  userUuid: string,
): Promise<number | null> => {
  const admin = await Admin.findOne({
    where: { admin_user: userUuid },
    attributes: ["admin_id"],
  });

  if (!admin) return null;
  return admin.getDataValue("admin_id") as number;
};

export const insertBarbershop = async (
  data: BarbershopAttributes,
  transaction: Transaction,
) => {
  return await Barbershop.create(data, { transaction });
};

import { Transaction } from "sequelize";
import { Admin, Barbershop } from "../../../../../global/db/model";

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
    attributes: [
      "barbershop_id",
      "barbershop_name",
      "barbershop_phone",
      "barbershop_address",
      "barbershop_description",
      "barbershop_profile_url",
      "barbershop_cover_url",
    ],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

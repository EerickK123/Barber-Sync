import { Transaction } from "sequelize";
import { Admin, Barbershop } from "../../../../../global/db/model";

export const findOwnedBarbershopForUpdate = async (
  adminUuid: string,
  barbershopId: number,
  transaction: Transaction,
) => {
  const admin = await Admin.findOne({
    where: { admin_user: adminUuid },
    attributes: ["admin_id"],
    transaction,
  });
  if (!admin) return null;

  const adminId = admin.getDataValue("admin_id") as number;
  return Barbershop.findOne({
    where: {
      barbershop_id: barbershopId,
      barbershop_admin: adminId,
    },
    attributes: [
      "barbershop_id",
      "barbershop_name",
      "barbershop_private_code",
    ],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
};

export const updatePrivateCode = async (
  barbershopId: number,
  privateCode: string,
  transaction: Transaction,
): Promise<void> => {
  await Barbershop.update(
    { barbershop_private_code: privateCode },
    {
      where: { barbershop_id: barbershopId },
      transaction,
    },
  );
};

import { Admin, Barbershop } from "../../../../../global/db/model";
import { BarbershopPrivateCode } from "../types/get_barbershop_private_code.types";

export const findBarbershopPrivateCodeForAdmin = async (
  adminUuid: string,
  barbershopId: number,
): Promise<BarbershopPrivateCode | null> => {
  const admin = await Admin.findOne({
    where: { admin_user: adminUuid },
    attributes: ["admin_id"],
  });
  if (!admin) return null;
  const adminId = admin.getDataValue("admin_id") as number;

  const barbershop = await Barbershop.findOne({
    where: {
      barbershop_id: barbershopId,
      barbershop_admin: adminId,
    },
    attributes: [
      "barbershop_id",
      "barbershop_name",
      "barbershop_private_code",
    ],
  });
  if (!barbershop) return null;

  return {
    id: barbershop.getDataValue("barbershop_id") as number,
    name: barbershop.getDataValue("barbershop_name") as string,
    privateCode: barbershop.getDataValue("barbershop_private_code") as string,
  };
};

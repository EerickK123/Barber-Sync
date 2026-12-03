import { Admin, Barbershop } from "../../../../global/db/model";
import { throwErrorHelper } from "../../../../global/helpers";
import { findBarbershopEmployees } from "./get_barbershop_employees.model";

export const getBarbershopEmployees = async (
  userUuid: string,
  barbershopId: number,
  includeInactive: boolean,
) => {
  const admin = await Admin.findOne({
    where: { admin_user: userUuid },
    attributes: ["admin_id"],
  });
  if (!admin) {
    return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
  }

  const barbershop = await Barbershop.findOne({
    where: {
      barbershop_id: barbershopId,
      barbershop_admin: admin.getDataValue("admin_id"),
    },
    attributes: ["barbershop_id"],
  });
  if (!barbershop) {
    return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
  }

  return findBarbershopEmployees(userUuid, barbershopId, includeInactive);
};

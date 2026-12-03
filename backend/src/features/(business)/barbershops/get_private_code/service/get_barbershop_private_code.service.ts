import { throwErrorHelper } from "../../../../../global/helpers";
import { findBarbershopPrivateCodeForAdmin } from "../model/get_barbershop_private_code.model";
import { BarbershopPrivateCode } from "../types/get_barbershop_private_code.types";

export const getBarbershopPrivateCodeService = async (
  adminUuid: string,
  barbershopId: number,
): Promise<BarbershopPrivateCode> => {
  const barbershop = await findBarbershopPrivateCodeForAdmin(
    adminUuid,
    barbershopId,
  );
  if (!barbershop) {
    return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
  }

  return barbershop;
};

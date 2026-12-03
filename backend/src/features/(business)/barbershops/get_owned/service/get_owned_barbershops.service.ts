import { throwErrorHelper } from "../../../../../global/helpers";
import {
  findOwnedBarbershopDetail,
  findOwnedBarbershops,
} from "../model/get_owned_barbershops.model";

export const getOwnedBarbershops = async (userUuid: string) => {
  const barbershops = await findOwnedBarbershops(userUuid);
  if (barbershops === null) {
    return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
  }
  return barbershops;
};

export const getOwnedBarbershopDetail = async (
  userUuid: string,
  barbershopId: number,
) => {
  const barbershop = await findOwnedBarbershopDetail(userUuid, barbershopId);
  if (!barbershop) {
    return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
  }
  return barbershop;
};

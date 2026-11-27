import {
  createUserDTO,
  createUserService,
} from "../../../(global)/create_user";
import { authService } from "../../../(global)/auth/service/auth.service";
import { authDTO } from "../../../(global)/auth/types/auth.types";
import { throwErrorHelper } from "../../../../global/helpers";
import { AppOrigin, UserRole } from "../../../../global/types/global-types";
import { insertAdmin } from "../model/create_business_admin.model";
import { createAdminDTO } from "../types/create_business_admin.types";
import { v4 as uuidv4 } from "uuid";

export const createAdminService = async (
  createAdminData: createAdminDTO,
  origin: AppOrigin,
  device: string,
  file?: Express.Multer.File,
) => {
  const {
    user_email,
    user_password,
    user_lastname,
    user_name,
    user_phone,
    admin_phone_alt,
  } = createAdminData;

  const insertData = {
    uuid: uuidv4(),
    user_role: UserRole.BusinessAdmin,
    user_email,
    user_password,
    user_lastname,
    user_name,
    user_phone,
  } as createUserDTO;

  const newUser = await createUserService(insertData, file);
  const userUuid = newUser.getDataValue("uuid");

  if (!userUuid) {
    throwErrorHelper("ERROR.ADMIN.USER_UUID_NOT_FOUND", 500);
  }

  await insertAdmin(userUuid, admin_phone_alt);

  const credentials: authDTO = {
    email: user_email,
    password: user_password,
  };

  return await authService(credentials, origin, device);
};
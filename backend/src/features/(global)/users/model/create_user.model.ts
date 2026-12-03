import { User } from "../../../../global/db/model";
import { createUserDTO } from "../types/create_user.types";
import { Transaction } from "sequelize";

export const findOrCreateUser = async (
  data: createUserDTO & { uuid: string },
  transaction?: Transaction,
) => {
  return await User.findOrCreate({
    where: { user_email: data.user_email },
    defaults: data,
    ...(transaction ? { transaction } : {}),
  });
};
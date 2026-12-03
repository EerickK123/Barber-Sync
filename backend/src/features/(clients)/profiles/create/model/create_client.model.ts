import { Client } from "../../../../../global/db/model";
import { Transaction } from "sequelize";

export const insertClient = async (
  userUuid: string,
  transaction?: Transaction,
) => {
  return await Client.create({
    client_user: userUuid,
  }, { transaction });
};
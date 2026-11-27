import { Admin } from "../../../../global/db/model";
import { Transaction } from "sequelize";

export const insertAdmin = async (
  userUuid: string,
  adminPhoneAlt?: string | null,
  transaction?: Transaction,
) => {
  return await Admin.create(
    {
      admin_user: userUuid,
      admin_phone_alt: adminPhoneAlt ?? null,
    },
    { transaction },
  );
};
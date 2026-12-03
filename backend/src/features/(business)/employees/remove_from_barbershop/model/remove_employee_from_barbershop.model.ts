import { Transaction } from "sequelize";
import { Admin, Barbershop, Employee } from "../../../../../global/db/model";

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

export const findOwnedBarbershop = async (
  barbershopId: number,
  adminId: number,
  transaction: Transaction,
): Promise<boolean> => {
  const barbershop = await Barbershop.findOne({
    where: {
      barbershop_id: barbershopId,
      barbershop_admin: adminId,
    },
    attributes: ["barbershop_id"],
    transaction,
  });

  return Boolean(barbershop);
};

export const findEmployeeMembership = async (
  barbershopId: number,
  employeeId: number,
  transaction: Transaction,
) =>
  Employee.findOne({
    where: {
      employee_id: employeeId,
      employee_barbershop: barbershopId,
    },
    attributes: ["employee_id"],
    transaction,
  });

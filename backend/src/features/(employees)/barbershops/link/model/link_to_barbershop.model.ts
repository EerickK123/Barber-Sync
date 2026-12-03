import { Barbershop, Employee } from "../../../../../global/db/model";
import { Transaction } from "sequelize";


export const findBarbershopById = async (
  id: number,
  transaction?: Transaction,
  lock = false,
) => {
  return await Barbershop.findByPk(id, {
    attributes: [
      "barbershop_id",
      "barbershop_private_code",
      "barbershop_admin",
    ],
    ...(transaction ? { transaction } : {}),
    ...(transaction && lock ? { lock: transaction.LOCK.UPDATE } : {}),
  });
};

export const findEmployeeLink = async (
  barbershopId: number,
  employeeUuid: string,
  transaction?: Transaction,
  lock = false,
) =>
  Employee.findOne({
    where: {
      employee_barbershop: barbershopId,
      employee_user: employeeUuid,
    },
    attributes: ["employee_id", "employee_is_active"],
    ...(transaction ? { transaction } : {}),
    ...(transaction && lock ? { lock: transaction.LOCK.UPDATE } : {}),
  });

export const updateBarbershopPrivateCode = async (
  id: number,
  newCode: string,
  transaction?: Transaction,
) => {
  return await Barbershop.update(
    { barbershop_private_code: newCode },
    { where: { barbershop_id: id }, transaction },
  );
};

export const linkEmployeeToBarbershop = async (
  id: number,
  uuid: string,
  transaction?: Transaction,
) => {
  const [, created] = await Employee.findOrCreate({
    where: { employee_barbershop: id, employee_user: uuid },
    defaults: { employee_barbershop: id, employee_user: uuid },
    transaction,
  });
  return created;
};

export const reactivateEmployeeLink = async (
  employeeId: number,
  transaction: Transaction,
): Promise<boolean> => {
  const [updatedCount] = await Employee.update(
    { employee_is_active: true },
    {
      where: { employee_id: employeeId, employee_is_active: false },
      transaction,
    },
  );
  return updatedCount > 0;
};
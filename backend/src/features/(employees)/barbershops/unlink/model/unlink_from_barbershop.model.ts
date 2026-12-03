import { Transaction } from "sequelize";
import { Employee } from "../../../../../global/db/model";

export const findEmployeeMembership = async (
  employeeUuid: string,
  barbershopId: number,
  transaction: Transaction,
) =>
  Employee.findOne({
    where: {
      employee_user: employeeUuid,
      employee_barbershop: barbershopId,
      employee_is_active: true,
    },
    attributes: ["employee_id"],
    transaction,
  });

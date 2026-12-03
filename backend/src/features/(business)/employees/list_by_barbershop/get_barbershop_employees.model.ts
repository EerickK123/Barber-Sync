import type { Model } from "sequelize";
import {
  Admin,
  Employee,
  ServiceByBarbershop,
  ServiceByEmployee,
  User,
} from "../../../../global/db/model";

export const findBarbershopEmployees = async (
  userUuid: string,
  barbershopId: number,
  includeInactive: boolean,
) => {
  const admin = await Admin.findOne({
    where: { admin_user: userUuid },
    attributes: ["admin_id"],
  });
  if (!admin) return null;

  const employees = await Employee.findAll({
    where: {
      employee_barbershop: barbershopId,
      ...(!includeInactive ? { employee_is_active: true } : {}),
    },
    attributes: ["employee_id", "employee_is_active"],
    include: [
      {
        model: User,
        as: "User",
        attributes: ["uuid", "user_name", "user_lastname", "user_phone", "user_avatar"],
        required: true,
      },
    ],
    order: [["employee_id", "ASC"]],
  });

  const employeesWithServices = await Promise.all(
    employees.map(async (employee) => {
      const employeeId = employee.getDataValue("employee_id") as number;
      const serviceLinks = await ServiceByEmployee.findAll({
        where: { sxe_employee: employeeId },
        attributes: ["sxe_service"],
        include: [
          {
            model: ServiceByBarbershop,
            as: "ServiceDetails",
            where: { sxb_barbershop: barbershopId, sxb_is_active: true },
            attributes: [
              "sxb_id",
              "sxb_service_name",
              "sxb_service_duration",
              "sxb_price",
            ],
            required: true,
          },
        ],
      });

      const user = employee.get("User") as Model;
      return {
        id: employeeId,
        isActive: employee.getDataValue("employee_is_active") as boolean,
        user: {
          uuid: user.getDataValue("uuid") as string,
          name: user.getDataValue("user_name") as string,
          lastName: user.getDataValue("user_lastname") as string,
          phone: user.getDataValue("user_phone") as string,
          avatar: (user.getDataValue("user_avatar") as string | null) ?? null,
        },
        services: serviceLinks.map((link) => {
          const service = link.get("ServiceDetails") as Model;
          return {
            id: service.getDataValue("sxb_id") as number,
            name: service.getDataValue("sxb_service_name") as string,
            duration: service.getDataValue("sxb_service_duration") as string,
            price: Number(service.getDataValue("sxb_price")),
          };
        }),
      };
    }),
  );

  return employeesWithServices;
};

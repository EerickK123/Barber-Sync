import { Router } from "express";
import createBarbershopRoute from "./create_barbershop/create_barbershop.route";
import getBarbershopPrivateCodeRoute from "./get_barbershop_private_code/get_barbershop_private_code.route";
import rotateBarbershopPrivateCodeRoute from "./rotate_barbershop_private_code/rotate_barbershop_private_code.route";
import uploadBarbershopGalleryRoute from "./upload_barbershop_gallery/upload_barbershop_gallery.route";
import createBarbershopServiceRoute from "./create_barbershop_service/create_barbershop_service.route";
import manageBarbershopScheduleRoute from "./manage_barbershop_schedule/manage_barbershop_schedule.route";
import removeEmployeeFromBarbershopRoute from "./remove_employee_from_barbershop/remove_employee_from_barbershop.route";
import updateBarbershopRoute from "./update_barbershop/update_barbershop.route";
import getOwnedBarbershopsRoute from "./get_owned_barbershops/get_owned_barbershops.route";
import getBarbershopEmployeesRoute from "./get_barbershop_employees/get_barbershop_employees.route";
import getBusinessReservationsRoute from "./get_business_reservations/get_business_reservations.route";
import manageBarbershopServicesRoute from "./manage_barbershop_services/manage_barbershop_services.route";
import getBusinessSubscriptionRoute from "./get_business_subscription/get_business_subscription.route";
import deleteBarbershopRoute from "./delete_barbershop/delete_barbershop.route";

const router = Router();

router.use("/createBarbershop", createBarbershopRoute);
router.use("/getBarbershopPrivateCode", getBarbershopPrivateCodeRoute);
router.use("/rotateBarbershopPrivateCode", rotateBarbershopPrivateCodeRoute);
router.use(uploadBarbershopGalleryRoute);
router.use(createBarbershopServiceRoute);
router.use(manageBarbershopScheduleRoute);
router.use(removeEmployeeFromBarbershopRoute);
router.use(updateBarbershopRoute);
router.use(getOwnedBarbershopsRoute);
router.use(getBarbershopEmployeesRoute);
router.use(getBusinessReservationsRoute);
router.use(manageBarbershopServicesRoute);
router.use(getBusinessSubscriptionRoute);
router.use(deleteBarbershopRoute);

export default router;
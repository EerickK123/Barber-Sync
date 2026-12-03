import { Router } from "express";
import LinkEmployeeToBarbershopRoute from "./barbershops/link/link_to_barbershop.route";
import getBarbershopServicesRoute from "./services/list_by_barbershop/get_barbershop_services.route";
import syncEmployeeServicesRoute from "./services/sync/sync_employee_services.route";
import getOnboardingStatusRoute from "./profiles/onboarding_status/onboarding_status.route";
import getEmployeeScheduleRoute from "./schedule/get_employee_schedule.route";
import cancelReservationRoute from "./reservations/cancel_reservation.route";
import unlinkFromBarbershopRoute from "./barbershops/unlink/unlink_from_barbershop.route";
const router = Router();


router.use("/linkEmployeeToBarbershop", LinkEmployeeToBarbershopRoute);
router.use("/getBarbershopServices", getBarbershopServicesRoute);
router.use("/syncEmployeeServices", syncEmployeeServicesRoute);
router.use("/getOnboardingStatus", getOnboardingStatusRoute);

router.use("/getEmployeeSchedule", getEmployeeScheduleRoute);
router.use("/cancelReservation", cancelReservationRoute);
router.use(unlinkFromBarbershopRoute);
export default router;

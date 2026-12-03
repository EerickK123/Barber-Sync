import { Router } from "express";
import getBarbershopsRoute from "./barbershops/list/get_barbershops.route";
import joinBarbershopRoute from "./barbershops/join/join_barbershop.route";
import getBarbershopProfileroute from "./barbershops/profile/barbershop_profile.route";
import createReservationroute from "./reservations/create/create_reservation.route";
import getClientProfile from "./profiles/get/client_profile.route";
import listClientReservationsRoute from "./reservations/list/list_client_reservations.route";
import updateClientProfileRoute from "./profiles/update/update_client_profile.route";
import updateReservationRoute from "./reservations/update/update_reservations.route";
const router = Router();

router.use("/getBarbershopProfile", getBarbershopProfileroute); // funciona
router.use("/getClientProfile", getClientProfile); //funciona

router.use("/createReservation", createReservationroute); // funciona, corregir validacion zod del uuid del empleado
router.use("/getBarbershops", getBarbershopsRoute); // funciona
router.use("/getClientReservations", listClientReservationsRoute); // funciona
router.use("/joinBarbershop", joinBarbershopRoute); //funciona

router.use("/updateClientProfile", updateClientProfileRoute); // (revisar si funciona, probable que si)
router.use("/updateReservation", updateReservationRoute); // revisar si funciona, corregir validacion zod del uuid del empleado

export default router;

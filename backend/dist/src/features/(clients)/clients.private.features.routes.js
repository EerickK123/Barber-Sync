"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const get_barbershops_route_1 = __importDefault(require("./get_barbershops_by_client/get_barbershops.route"));
const join_barbershop_route_1 = __importDefault(require("./join_barbershop/join_barbershop.route"));
const barbershop_profile_route_1 = __importDefault(require("./barbershop_profile/barbershop_profile.route"));
const create_reservation_route_1 = __importDefault(require("./create_reservation/create_reservation.route"));
const client_profile_route_1 = __importDefault(require("./client_profile/client_profile.route"));
const get_reservations_route_1 = __importDefault(require("./get_client_reservations/get_reservations.route"));
const update_client_profile_route_1 = __importDefault(require("./update_client_profile/update_client_profile.route"));
const update_reservation_route_1 = __importDefault(require("./update_reservations/update_reservation.route"));
const router = (0, express_1.Router)();
router.use("/getBarbershopProfile", barbershop_profile_route_1.default); // funciona
router.use("/getClientProfile", client_profile_route_1.default); //funciona
router.use("/createReservation", create_reservation_route_1.default); // funciona, corregir validacion zod del uuid del empleado
router.use("/getBarbershops", get_barbershops_route_1.default); // funciona
router.use("/getClientReservations", get_reservations_route_1.default); // funciona
router.use("/joinBarbershop", join_barbershop_route_1.default); //funciona
router.use("/updateClientProfile", update_client_profile_route_1.default); // (revisar si funciona, probable que si)
router.use("/updateReservation", update_reservation_route_1.default); // revisar si funciona, corregir validacion zod del uuid del empleado
exports.default = router;

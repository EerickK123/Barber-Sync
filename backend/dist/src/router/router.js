"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const features_public_routes_1 = __importDefault(require("../features/features.public.routes"));
const features_private_routes_1 = __importDefault(require("../features/features.private.routes"));
const middlewares_1 = require("../global/middlewares");
const router = (0, express_1.Router)();
router.use("/public", features_public_routes_1.default);
router.use("/private", middlewares_1.authMiddleware, features_private_routes_1.default);
exports.default = router;
/*
f
/--------------/ cliente routes /------------------/


export const API_ROUTES = {
  TEST: {
    CONNECTION: '/',
  },
  PUBLIC: {
    LOGIN: 'api/public/auth/login',
    REGISTER: 'api/public/clients/register',
    REFRESH: 'api/public/session/refresh',
  },

  PRIVATE: {
    REGISTER_PUSH_TOKEN: 'api/private/notifications/registerPushToken'
    GET_CLIENT_PROFILE: 'api/private/clients/getClientProfile',
    UPDATE_CLIENT_PROFILE: 'api/private/clients/updateClientProfile',
    GET_BARBERSHOPS: 'api/private/clients/getBarbershops',
    GET_BARBERSHOP_PROFILE: 'api/private/clients/getBarbershopProfile',
    JOIN_BARBERSHOP: 'api/private/clients/joinBarbershop',
    CREATE_RESERVATION: 'api/private/clients/createReservation',
    GET_RESERVATIONS: 'api/private/clients/getClientReservations',
    UPDATE_RESERVATION: 'api/private/clients/updateReservations',
  },
} as const;
*/
/*

/--------------/ employee routes /------------------/


export const API_ROUTES = {
  TEST: {
    CONNECTION: '/',
  },
  PUBLIC: {
    LOGIN: 'api/public/auth/login',
    REGISTER: 'api/public/employees/register',
    REFRESH: 'api/public/session/refresh',
  },
  PRIVATE: {
    REGISTER_PUSH_TOKEN: 'api/private/notifications/registerPushToken'
    LINK_TO_BARBERSHOP: "api/private/employees/linkEmployeeToBarbershop",
    GET_BARBERSHOP_SERVICES: "api/private/employees/getBarbershopServices",
    SYNC_EMPLOYEE_SERVICES: "api/private/employees/syncEmployeeServices",
    GET_ONBOARDING_STATUS: "api/private/employees/getOnboardingStatus",

  },
} as const;
*/

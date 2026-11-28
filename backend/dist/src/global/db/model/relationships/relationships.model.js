"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupAssociations = void 0;
const index_1 = require("../index");
const setupAssociations = () => {
    // --- ROLE & USER ---
    index_1.Role.hasMany(index_1.User, { foreignKey: "user_role" });
    index_1.User.belongsTo(index_1.Role, { foreignKey: "user_role", as: "Role" });
    // --- ADMIN & CLIENT PROFILES ---
    index_1.User.hasOne(index_1.Admin, { foreignKey: "admin_user", as: "AdminProfile" });
    index_1.Admin.belongsTo(index_1.User, { foreignKey: "admin_user", as: "User" });
    index_1.User.hasOne(index_1.Client, { foreignKey: "client_user", as: "ClientProfile" });
    index_1.Client.belongsTo(index_1.User, { foreignKey: "client_user", as: "User" });
    // --- BARBERSHOP & ADMIN ---
    index_1.Admin.hasMany(index_1.Barbershop, {
        foreignKey: "barbershop_admin",
        as: "ManagedBarbershops",
    });
    index_1.Barbershop.belongsTo(index_1.Admin, { foreignKey: "barbershop_admin", as: "Admin" });
    // --- BARBERSHOP GALLERY ---
    index_1.Barbershop.hasMany(index_1.BarbershopGallery, {
        foreignKey: "gallery_barbershop",
        as: "Gallery",
    });
    index_1.BarbershopGallery.belongsTo(index_1.Barbershop, { foreignKey: "gallery_barbershop" });
    // --- BARBERSHOP CLIENTS ---
    index_1.Barbershop.hasMany(index_1.BarbershopByClient, {
        foreignKey: "bxc_barbershop",
        as: "BarbershopClients",
    });
    index_1.BarbershopByClient.belongsTo(index_1.Barbershop, { foreignKey: "bxc_barbershop" });
    index_1.User.hasMany(index_1.BarbershopByClient, {
        foreignKey: "bxc_client",
        as: "VisitedBarbershops",
    });
    index_1.BarbershopByClient.belongsTo(index_1.User, {
        foreignKey: "bxc_client",
        as: "Client",
    });
    // --- EMPLOYEES ---
    index_1.Barbershop.hasMany(index_1.Employee, {
        foreignKey: "employee_barbershop",
        as: "Employees",
    });
    index_1.Employee.belongsTo(index_1.Barbershop, {
        foreignKey: "employee_barbershop",
        as: "Barbershop",
    });
    index_1.User.hasMany(index_1.Employee, {
        foreignKey: "employee_user",
        as: "EmployeeProfiles",
    });
    index_1.Employee.belongsTo(index_1.User, { foreignKey: "employee_user", as: "User" });
    // --- SCHEDULE ---
    index_1.Barbershop.hasMany(index_1.Schedule, {
        foreignKey: "schedule_barbershop",
        as: "Schedules",
    });
    index_1.Schedule.belongsTo(index_1.Barbershop, { foreignKey: "schedule_barbershop" });
    // --- SERVICES ---
    index_1.Barbershop.hasMany(index_1.ServiceByBarbershop, {
        foreignKey: "sxb_barbershop",
        as: "BarbershopServices",
    });
    index_1.ServiceByBarbershop.belongsTo(index_1.Barbershop, { foreignKey: "sxb_barbershop" });
    index_1.Employee.hasMany(index_1.ServiceByEmployee, {
        foreignKey: "sxe_employee",
        as: "EmployeeServices",
    });
    index_1.ServiceByEmployee.belongsTo(index_1.Employee, { foreignKey: "sxe_employee" });
    index_1.ServiceByBarbershop.hasMany(index_1.ServiceByEmployee, {
        foreignKey: "sxe_service",
        as: "Providers",
    });
    index_1.ServiceByEmployee.belongsTo(index_1.ServiceByBarbershop, {
        foreignKey: "sxe_service",
        as: "ServiceDetails",
    });
    // --- RESERVATIONS ---
    index_1.User.hasMany(index_1.Reservation, {
        foreignKey: "reservation_client",
        as: "UserReservations",
    });
    index_1.Reservation.belongsTo(index_1.User, {
        foreignKey: "reservation_client",
        as: "Client",
    });
    index_1.Employee.hasMany(index_1.Reservation, {
        foreignKey: "reservation_employee",
        as: "Reservations",
    });
    index_1.Reservation.belongsTo(index_1.Employee, {
        foreignKey: "reservation_employee",
        as: "Employee",
    });
    index_1.ServiceByBarbershop.hasMany(index_1.Reservation, {
        foreignKey: "reservation_service",
    });
    index_1.Reservation.belongsTo(index_1.ServiceByBarbershop, {
        foreignKey: "reservation_service",
        as: "ServiceDetails",
    });
    index_1.Barbershop.hasMany(index_1.Reservation, {
        foreignKey: "reservation_barbershop",
        as: "BarbershopReservations",
    });
    index_1.Reservation.belongsTo(index_1.Barbershop, {
        foreignKey: "reservation_barbershop",
        as: "Barbershop",
    });
    index_1.Status.hasMany(index_1.Reservation, { foreignKey: "reservation_status" });
    index_1.Reservation.belongsTo(index_1.Status, {
        foreignKey: "reservation_status",
        as: "Status",
    });
    // --- LOGS ---
    index_1.Barbershop.hasMany(index_1.Log, { foreignKey: "log_barbershop", as: "Logs" });
    index_1.Log.belongsTo(index_1.Barbershop, { foreignKey: "log_barbershop" });
    index_1.User.hasMany(index_1.Log, { foreignKey: "log_user", as: "Logs" });
    index_1.Log.belongsTo(index_1.User, { foreignKey: "log_user" });
    index_1.ActionCode.hasMany(index_1.Log, { foreignKey: "log_action_code" });
    index_1.Log.belongsTo(index_1.ActionCode, { foreignKey: "log_action_code", as: "Action" });
    index_1.User.hasMany(index_1.RefreshToken, {
        foreignKey: "rt_user",
        as: "RefreshTokens",
    });
    index_1.RefreshToken.belongsTo(index_1.User, {
        foreignKey: "rt_user",
        as: "User",
    });
    index_1.User.hasMany(index_1.NotificationToken, {
        foreignKey: "nt_user",
        as: "NotificationTokens",
    });
    index_1.NotificationToken.belongsTo(index_1.User, {
        foreignKey: "nt_user",
        as: "User",
    });
    index_1.User.hasOne(index_1.NotificationPreference, {
        foreignKey: "np_user",
        as: "NotificationPreferences",
    });
    index_1.NotificationPreference.belongsTo(index_1.User, {
        foreignKey: "np_user",
        as: "User",
    });
};
exports.setupAssociations = setupAssociations;

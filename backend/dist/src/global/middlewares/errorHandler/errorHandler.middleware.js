"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.globalErrorHandler = void 0;
const helpers_1 = require("../../helpers");
const INTERNAL_ERROR = {
    statusCode: 500,
    message: "ERROR.INTERNAL_SERVER",
};
const INVALID_REQUEST_ERROR = {
    statusCode: 400,
    message: "ERROR.REQUEST.INVALID",
};
const INVALID_FILE_ERROR = {
    statusCode: 400,
    message: "ERROR.MULTER.INVALID_FILE",
};
const SEQUELIZE_ERRORS = new Map([
    [
        "SequelizeUniqueConstraintError",
        { statusCode: 409, message: "ERROR.DATABASE.DUPLICATE_ENTRY" },
    ],
    [
        "SequelizeValidationError",
        { statusCode: 400, message: "ERROR.DATABASE.VALIDATION_FAILED" },
    ],
    [
        "SequelizeConnectionError",
        { statusCode: 503, message: "ERROR.DATABASE.CONNECTION_LOST" },
    ],
]);
const globalErrorHandler = (err, req, res, next) => {
    // Si ya se envió una respuesta, Express debe cerrar la conexión (no responder otra vez)
    if (res.headersSent)
        return next(err);
    const { statusCode, message } = resolveError(err);
    logServerError(req, err, statusCode);
    res.status(statusCode).json((0, helpers_1.createResponseHelper)(false, {}, message));
};
exports.globalErrorHandler = globalErrorHandler;
const resolveError = (err) => {
    const error = toErrorObject(err);
    for (const resolver of ERROR_RESOLVERS) {
        const result = resolver(error);
        if (result)
            return result;
    }
    return INTERNAL_ERROR;
};
const toErrorObject = (err) => typeof err === "object" && err !== null ? err : { message: String(err) };
const logServerError = (req, err, statusCode) => {
    if (statusCode < 500)
        return;
    console.error(`[ERROR] ${req.method} ${req.originalUrl}`, err);
};
const sequelizeErrorHandler = (err) => { var _a; return (_a = SEQUELIZE_ERRORS.get(err.name)) !== null && _a !== void 0 ? _a : null; };
const multerErrorHandler = (err) => err.name === "MulterError" ? INVALID_FILE_ERROR : null;
const isAppError = (err) => typeof err.message === "string" && err.message.startsWith("ERROR.");
const getAppErrorStatus = (err) => err.status || INTERNAL_ERROR.statusCode;
// Errores propios (throwErrorHelper): su mensaje ya es un código ERROR.*
const appErrorHandler = (err) => isAppError(err)
    ? { statusCode: getAppErrorStatus(err), message: err.message }
    : null;
const getHttpStatus = (err) => Number(err.status || err.statusCode);
const isClientErrorStatus = (status) => status >= 400 && status < 500;
// Errores de librerías con status 4xx (JSON mal formado, body muy grande, etc.)
const libraryClientErrorHandler = (err) => isClientErrorStatus(getHttpStatus(err))
    ? Object.assign(Object.assign({}, INVALID_REQUEST_ERROR), { statusCode: getHttpStatus(err) }) : null;
// Orden de prioridad: el primero que reconozca el error gana
const ERROR_RESOLVERS = [
    sequelizeErrorHandler,
    multerErrorHandler,
    appErrorHandler,
    libraryClientErrorHandler,
];

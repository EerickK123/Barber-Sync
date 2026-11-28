"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const helpers_1 = require("../../helpers");
const authMiddleware = (req, res, next) => {
    try {
        const rawToken = getToken(req);
        verifyTokenSyntax(rawToken);
        const secretKey = validateSecretKey();
        const decodedToken = jsonwebtoken_1.default.verify(rawToken, secretKey);
        validateDecodedToken(decodedToken);
        const currentTime = Math.floor(Date.now() / 1000);
        const payload = decodedToken;
        if (payload.exp && payload.exp < currentTime) {
            (0, helpers_1.throwErrorHelper)("ERROR.AUTH.TOKEN_EXPIRED", 401);
        }
        req.userPayload = {
            uuid: payload.uuid,
            user_role: payload.user_role,
            user_name: payload.user_name,
            user_lastname: payload.user_lastname,
        };
        next();
    }
    catch (error) {
        const statusCode = error.status || 401;
        const jwtErrorMap = {
            TokenExpiredError: "ERROR.AUTH.TOKEN_EXPIRED",
            JsonWebTokenError: "ERROR.AUTH.INVALID_TOKEN",
        };
        const errorMessage = jwtErrorMap[error.name] || error.message;
        return res
            .status(statusCode)
            .json((0, helpers_1.createResponseHelper)(false, {}, errorMessage));
    }
};
exports.authMiddleware = authMiddleware;
const getToken = (req) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        (0, helpers_1.throwErrorHelper)("ERROR.AUTH.MISSING_TOKEN", 401);
    }
    return authHeader === null || authHeader === void 0 ? void 0 : authHeader.split(" ")[1];
};
const verifyTokenSyntax = (token) => {
    const tokenRegex = /^[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*$/;
    if (token.length < 10 || token.length > 512 || !tokenRegex.test(token)) {
        (0, helpers_1.throwErrorHelper)("ERROR.AUTH.INVALID_TOKEN_FORMAT", 400);
    }
};
const validateSecretKey = () => {
    const secretKey = process.env.JWT_SECRET;
    if (!secretKey) {
        (0, helpers_1.throwErrorHelper)("ERROR.AUTH.MISSING_JWT_SECRET_KEY", 500);
    }
    return secretKey;
};
const validateDecodedToken = (decoded) => {
    if (typeof decoded !== "object" || decoded === null || !decoded.uuid) {
        (0, helpers_1.throwErrorHelper)("ERROR.AUTH.INVALID_TOKEN", 401);
    }
};

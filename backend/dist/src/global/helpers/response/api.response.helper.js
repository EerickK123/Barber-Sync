"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createResponseHelper = void 0;
const createResponseHelper = (success, result, message) => {
    return {
        success,
        result,
        message,
    };
};
exports.createResponseHelper = createResponseHelper;

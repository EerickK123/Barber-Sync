"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const router_1 = __importDefault(require("./router/router"));
const middlewares_1 = require("./global/middlewares");
const model_1 = require("./global/db/model");
const db_config_1 = require("./global/db/config/db-config");
const dotenv_1 = __importDefault(require("dotenv"));
const app = (...args_1) => __awaiter(void 0, [...args_1], void 0, function* (port = 3000) {
    dotenv_1.default.config();
    const App = (0, express_1.default)();
    App.use((0, cors_1.default)());
    App.use(express_1.default.json());
    (0, model_1.setupAssociations)();
    try {
        yield db_config_1.db_pool.authenticate();
        console.log("Conexión a la base de datos establecida correctamente.");
    }
    catch (error) {
        console.error("No se pudo conectar a la base de datos:", error);
        process.exit(1);
    }
    App.get("/", (req, res) => {
        const testResponse = {
            success: true,
            result: {
                service: "backend",
                status: "online",
            },
            message: "backend en linea",
        };
        res.json(testResponse);
    });
    App.use("/api", router_1.default);
    App.use(middlewares_1.globalErrorHandler);
    App.listen(port, () => {
        console.log(`Servidor corriendo en la red local en el puerto ${port}`);
    });
    return App;
});
exports.app = app;

import { app } from "./app";
import { initCronJobs } from "./global/cron/start/start.cron";
import dotenv from "dotenv";

dotenv.config();

const main = async () => {
  const configuredPort = Number(process.env.PORT);
  const port =
    Number.isInteger(configuredPort) && configuredPort > 0
      ? configuredPort
      : 3000;

  await app(port);
  initCronJobs();
};

void main();

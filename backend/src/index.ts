import { initializeEnvironment } from "./global/config/env.config";

const main = async () => {
  initializeEnvironment();

  const configuredPort = Number(process.env.PORT);
  const port =
    Number.isInteger(configuredPort) && configuredPort > 0
      ? configuredPort
      : 3000;

  const { app } = await import("./app");
  const { initCronJobs } = await import("./global/cron/start/start.cron");

  await app(port);
  initCronJobs();
};

void main().catch((error: unknown) => {
  console.error("No se pudo iniciar el backend:", error);
  process.exitCode = 1;
});

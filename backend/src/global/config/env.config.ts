import dotenv from "dotenv";

let jwtSecret: string | undefined;

export const initializeEnvironment = (): void => {
  dotenv.config();

  const configuredSecret = process.env.JWT_SECRET;
  if (!configuredSecret || configuredSecret.trim().length === 0) {
    throw new Error("JWT_SECRET must be configured before startup.");
  }

  jwtSecret = configuredSecret;
};

export const getJwtSecret = (): string => {
  if (!jwtSecret) {
    throw new Error("The runtime environment has not been initialized.");
  }

  return jwtSecret;
};

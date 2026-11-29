import crypto from "crypto";

const PRIVATE_CODE_LETTERS = "ABDEFGHIJKLMNOPQRSTUVWXYZ";
const PRIVATE_CODE_ALPHANUMERICS = "0123456789ABDEFGHIJKLMNOPQRSTUVWXYZ";
const PUBLIC_CODE_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const generateBarbershopPrivateCode = (barbershopId: number): string => {
  const firstLetter = randomCharacter(PRIVATE_CODE_LETTERS);
  const numberBlock = crypto.randomInt(0, 1000).toString().padStart(3, "0");
  const alphaNumericBlock = Array.from({ length: 3 }, () =>
    randomCharacter(PRIVATE_CODE_ALPHANUMERICS),
  ).join("");
  const mixedBlock = `${crypto.randomInt(0, 10)}${randomCharacter(
    PRIVATE_CODE_ALPHANUMERICS,
  )}${randomCharacter(PRIVATE_CODE_LETTERS)}`;

  return `${firstLetter}-${numberBlock}-${alphaNumericBlock}-${mixedBlock}-C${barbershopId}`;
};

export const generateBarbershopPublicCode = (): string => {
  const letters = Array.from({ length: 3 }, () =>
    randomCharacter(PUBLIC_CODE_LETTERS),
  ).join("");
  const digits = crypto.randomInt(0, 1000).toString().padStart(3, "0");
  return `${letters}-${digits}`;
};

const randomCharacter = (characters: string): string =>
  characters.charAt(crypto.randomInt(0, characters.length));

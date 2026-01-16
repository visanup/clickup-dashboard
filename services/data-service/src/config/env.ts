import dotenv from "dotenv";

dotenv.config();

const requireEnv = (key: string) => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing env var: ${key}`);
  }
  return value;
};

const toInt = (value: string | undefined, fallback: number) => {
  if (!value) {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  databaseUrl: requireEnv("DATABASE_URL"),
  cacheTtlSeconds: toInt(process.env.CACHE_TTL, 300),
  port: toInt(process.env.PORT, 7103),
  spaceId: process.env.CLICKUP_SPACE_ID ?? ""
};

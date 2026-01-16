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
  clickupToken: requireEnv("CLICKUP_API_TOKEN"),
  refreshIntervalSeconds: toInt(process.env.CLICKUP_REFRESH_INTERVAL, 86400),
  clickupSpaceId: requireEnv("CLICKUP_SPACE_ID"),
  databaseUrl: requireEnv("DATABASE_URL")
};

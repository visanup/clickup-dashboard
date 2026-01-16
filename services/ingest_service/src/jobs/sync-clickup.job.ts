import { env } from "../config/env";
import { syncSpace } from "../services/ingest.service";

export const runSyncJob = async () => {
  const started = Date.now();
  const result = await syncSpace(env.clickupSpaceId, env.clickupToken);
  const durationMs = Date.now() - started;

  return {
    ...result,
    durationMs
  };
};

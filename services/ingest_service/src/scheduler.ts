import { env } from "./config/env";
import { runSyncJob } from "./jobs/sync-clickup.job";

const intervalMs = Math.max(env.refreshIntervalSeconds, 60) * 1000;

export const startScheduler = () => {
  const run = async () => {
    try {
      const result = await runSyncJob();
      console.log(
        `Sync finished: ${result.listCount} lists, ${result.taskCount} tasks in ${result.durationMs}ms`
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message || error.name : String(error ?? "Unknown error");
      const detail =
        error instanceof Error && error.cause instanceof Error
          ? ` | cause: ${error.cause.message || error.cause.name}`
          : "";
      console.error(`Sync failed: ${message}${detail}`);
      if (error instanceof Error && error.stack) {
        console.error(error.stack);
      } else {
        console.error(error);
      }
    }
  };

  run();
  setInterval(run, intervalMs);
};

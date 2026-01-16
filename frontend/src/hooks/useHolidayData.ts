import { useEffect, useState } from "react";

import { fetchHolidays } from "../api/holidays.api";
import type { HolidayEntry } from "../types/holiday";

export const useHolidayData = () => {
  const [holidays, setHolidays] = useState<HolidayEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    fetchHolidays()
      .then((result) => {
        if (!active) {
          return;
        }
        setHolidays(result);
        setError(null);
      })
      .catch((err: Error) => {
        if (!active) {
          return;
        }
        setError(err.message);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const refresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return { holidays, error, loading, refresh };
};

import { useEffect, useState } from "react";

import { fetchDashboard } from "../api/dashboard.api";
import type { DashboardResponse } from "../types/dashboard";

export const useDashboardData = () => {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetchDashboard()
      .then((result) => {
        if (!active) {
          return;
        }
        setData(result);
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
  }, []);

  return { data, error, loading };
};

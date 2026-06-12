import { useCallback, useEffect, useState } from "react";
import { getPostgradApi } from "../api";
import type { AppDataSnapshot, DashboardSummary, HealthCheck } from "../types";

export function useAppData() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [data, setData] = useState<AppDataSnapshot | null>(null);
  const [health, setHealth] = useState<HealthCheck | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const postgrad = getPostgradApi();
      const [healthResult, summaryResult, snapshotResult] = await Promise.all([
        postgrad.health.check(),
        postgrad.dashboard.getSummary(),
        postgrad.data.getSnapshot()
      ]);
      setHealth(healthResult);
      setSummary(summaryResult);
      setData(snapshotResult);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unknown local runtime error.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const mutate = useCallback(
    async (label: string, action: () => Promise<unknown>) => {
      setIsMutating(true);
      setError(null);
      try {
        await action();
        await loadData();
        setToast(label);
        window.setTimeout(() => setToast(null), 2600);
      } catch (mutationError) {
        setError(mutationError instanceof Error ? mutationError.message : "Local write failed.");
      } finally {
        setIsMutating(false);
      }
    },
    [loadData]
  );

  return {
    summary,
    data,
    health,
    isLoading,
    isMutating,
    error,
    toast,
    loadData,
    mutate
  };
}

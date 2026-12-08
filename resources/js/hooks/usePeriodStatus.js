import { useCallback, useEffect, useState } from "react";
import { api } from "../utils/api";
import { getToken } from "../utils/auth";

const CACHE_KEY = "sipkl_active_period_v1";

function readCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function formatIndoDate(iso) {
  if (!iso) return "-";
  const clean = String(iso).slice(0, 10);
  const d = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(d.getTime())) return clean;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function usePeriodStatus() {
  const [statusData, setStatusData] = useState(() => readCache());
  const [loading, setLoading] = useState(() => !readCache());

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    const res = await api("/api/v1/active-period");
    if (res?.ok && res.data?.data) {
      setStatusData(res.data.data);
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(res.data.data));
      } catch {}
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const phase = statusData?.phase || "ongoing";
  const isLocked = statusData ? !statusData.is_operational : false;
  const period = statusData?.period || null;

  return {
    loading,
    phase,
    isLocked,
    period,
    message: statusData?.message || "",
    startFormatted: formatIndoDate(period?.start_date),
    endFormatted: formatIndoDate(period?.end_date),
    refreshPeriodStatus: refresh,
  };
}

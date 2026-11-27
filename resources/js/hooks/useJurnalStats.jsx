import { useCallback, useEffect, useMemo, useState } from "react";
import { PKL } from "../utils/profile";
import { api, getToken } from "../utils/api";

const HARIAN_KEY = "sipkl_jurnal_harian";
const PROJECT_KEY = "sipkl_jurnal_project";

const todayISO = () => new Date().toLocaleDateString("sv-SE");

function readList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function countWorkdays(startISO, endISO) {
  const end = new Date(`${endISO}T00:00:00`);
  let total = 0;
  for (let d = new Date(`${startISO}T00:00:00`); d <= end; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0) total += 1;
  }
  return total;
}

const TARGET_PROYEK = null;

const persen = (nilai, total) =>
  total > 0 ? Math.min(100, Math.round((nilai / total) * 100)) : 0;

export default function useJurnalStats() {
  const [harianList, setHarianList] = useState(() => (getToken() ? [] : readList(HARIAN_KEY)));
  const [projectList, setProjectList] = useState(() => (getToken() ? [] : readList(PROJECT_KEY)));

  const refreshStats = useCallback(async () => {
    if (!getToken()) {
      setHarianList(readList(HARIAN_KEY));
      setProjectList(readList(PROJECT_KEY));
      return;
    }

    const [jRes, pRes] = await Promise.all([
      api("/api/student/journals"),
      api("/api/student/projects"),
    ]);

    if (jRes.ok) {
      const rows = Array.isArray(jRes.data?.data) ? jRes.data.data : Array.isArray(jRes.data) ? jRes.data : [];
      setHarianList(
        rows.map((r) => ({
          id: r.id,
          tanggal: String(r.local_date || r.tanggal || "").slice(0, 10),
        }))
      );
    }

    if (pRes.ok) {
      const rows = Array.isArray(pRes.data?.data) ? pRes.data.data : Array.isArray(pRes.data) ? pRes.data : [];
      setProjectList(
        rows.map((r) => ({
          id: r.id,
          tanggal: String(r.started_at || r.tanggal || r.created_at || "").slice(0, 10),
        }))
      );
    }
  }, []);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  const stats = useMemo(() => {
    const today = todayISO();
    const akhir = PKL.selesai < today ? PKL.selesai : today;
    const inRange = (j) => j.tanggal >= PKL.mulai && j.tanggal <= akhir;

    const harian = harianList.filter(inRange);
    const project = projectList.filter(inRange);
    const hariKerja = countWorkdays(PKL.mulai, akhir);

    const proyekTerhitung = TARGET_PROYEK
      ? project.length
      : new Set(project.map((j) => j.tanggal)).size;

    return {
      harianPercent: persen(harian.length, hariKerja),
      projectPercent: persen(proyekTerhitung, TARGET_PROYEK ?? hariKerja),
      harianCount: harian.length,
      projectCount: project.length,
      filledToday: harian.some((j) => j.tanggal === today),
    };
  }, [harianList, projectList]);

  return { ...stats, refresh: refreshStats };
}

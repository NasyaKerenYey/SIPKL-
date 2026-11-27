import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MIN_NOTE_LENGTH,
  NOTE_REQUIRED,
  SELECTABLE,
  WEEK_LABELS,
  toKey,
} from "../utils/attendance";
import { PKL } from "../utils/profile";
import { serverNow } from "../utils/serverClock";
import {
  DEFAULT_SCHEDULE,
  LOCATION_REQUIRED,
  countWorkdays,
  scheduleFromPenempatan,
} from "../utils/attendanceRules";
import { api, getToken } from "../utils/api";
import { getUser } from "../utils/auth";

const STUDENT_CACHE_KEY = "sipkl_student_dashboard_v1";

const readCachedPenempatan = () => {
  try {
    const raw = sessionStorage.getItem(STUDENT_CACHE_KEY);
    return raw ? JSON.parse(raw)?.penempatan ?? null : null;
  } catch {
    return null;
  }
};

const hitungTerlambatDariJam = (timeStr, schedule = DEFAULT_SCHEDULE) => {
  if (!timeStr || !/^\d{2}:\d{2}/.test(timeStr)) return 0;
  const [h, m] = timeStr.slice(0, 5).split(":").map(Number);
  const [sh, sm] = (schedule?.jamMasuk || "08:00").split(":").map(Number);
  const diff = h * 60 + m - (sh * 60 + sm);
  const tol = schedule?.toleransiMenit ?? DEFAULT_SCHEDULE.toleransiMenit;
  return diff > tol ? diff : 0;
};

const gagal = (res) => ({
  ok: false,
  reason: res.status === 409 ? "filled" : "server",
  message: res.data?.message ?? "Gagal menghubungi server.",
});

const getLocalKey = () => `sipkl_absensi_${getUser()?.id ?? "guest"}`;

const readLocalRecords = () => {
  try {
    return JSON.parse(localStorage.getItem(getLocalKey()) || "{}");
  } catch {
    return {};
  }
};

const writeLocalRecords = (data) => {
  try {
    localStorage.setItem(getLocalKey(), JSON.stringify(data));
  } catch {
    // Jika kuota localStorage penuh oleh foto lama, pertahankan 10 foto terbaru
    try {
      const keys = Object.keys(data).sort((a, b) => b.localeCompare(a));
      const trimmed = {};
      keys.forEach((k, idx) => {
        trimmed[k] = idx < 10 ? data[k] : { ...data[k], photo: undefined };
      });
      localStorage.setItem(getLocalKey(), JSON.stringify(trimmed));
    } catch {
      /* abaikan */
    }
  }
};

let endpointMissing = false;

export default function useAttendance({ schedule: scheduleProp, penempatan: penempatanProp } = {}) {
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 60000);
    return () => clearInterval(id);
  }, []);

  const [rawRecords, setRawRecords] = useState(() => readLocalRecords());
  const [loading, setLoading] = useState(() => Boolean(getToken()) && !endpointMissing);
  const busy = useRef(false);

  const penempatan = penempatanProp ?? readCachedPenempatan();
  const activeSchedule = useMemo(
    () => scheduleProp ?? scheduleFromPenempatan(penempatan) ?? DEFAULT_SCHEDULE,
    [scheduleProp, penempatan]
  );

  const periodStart = useMemo(() => {
    if (penempatan?.mulai) return String(penempatan.mulai).slice(0, 10);
    if (!getToken() && PKL?.mulai) return String(PKL.mulai).slice(0, 10);
    return null;
  }, [penempatan?.mulai]);

  const periodEnd = useMemo(() => {
    if (penempatan?.selesai) return String(penempatan.selesai).slice(0, 10);
    if (!getToken() && PKL?.selesai) return String(PKL.selesai).slice(0, 10);
    return null;
  }, [penempatan?.selesai]);

  const refresh = useCallback(async () => {
    if (!getToken() || endpointMissing) {
      setRawRecords(readLocalRecords());
      setLoading(false);
      return;
    }
    const res = await api("/api/siswa/absensi");
    if (res.status === 404) {
      endpointMissing = true;
      setRawRecords(readLocalRecords());
    } else if (res.ok) {
      setRawRecords(res.data.records ?? {});
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const todayKey = toKey(now);

  // Normalisasi foto & keterlambatan + isi otomatis ALPA untuk hari kerja PKL yang terlewat
  const records = useMemo(() => {
    const merged = {};
    Object.entries(rawRecords).forEach(([key, rec]) => {
      if (!rec) return;
      const computedLate =
        rec.status === "HADIR"
          ? rec.menitTerlambat ??
            rec.menit_terlambat ??
            hitungTerlambatDariJam(rec.time, activeSchedule)
          : 0;
      merged[key] = {
        ...rec,
        photo: rec.photo || rec.foto || rec.foto_url || rec.foto_bukti || undefined,
        menitTerlambat: computedLate > 0 ? computedLate : undefined,
      };
    });

    if (!periodStart || periodStart >= todayKey) return merged;

    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yesterdayKey = toKey(yesterday);
    const limitKey = periodEnd && periodEnd < yesterdayKey ? periodEnd : yesterdayKey;

    if (periodStart <= limitKey) {
      for (
        let d = new Date(`${periodStart}T00:00:00`);
        toKey(d) <= limitKey;
        d.setDate(d.getDate() + 1)
      ) {
        if (d.getDay() === 0) continue;
        const key = toKey(d);
        if (!merged[key]) {
          merged[key] = {
            status: "ALPA",
            time: "",
            note: "Tidak mengisi absensi (Alpa otomatis)",
            autoAlpa: true,
          };
        }
      }
    }
    return merged;
  }, [rawRecords, activeSchedule, periodStart, periodEnd, todayKey, now]);

  useEffect(() => {
    if (getToken() && !endpointMissing) return;
    const local = readLocalRecords();
    let changed = false;
    Object.entries(records).forEach(([key, rec]) => {
      if (rec?.autoAlpa && !local[key]) {
        local[key] = rec;
        changed = true;
      }
    });
    if (changed) writeLocalRecords(local);
  }, [records]);

  const inPeriod = (key) =>
    (!periodStart || key >= periodStart) && (!periodEnd || key <= periodEnd);

  const todayRecord = records[todayKey];
  const isSunday = now.getDay() === 0;
  const canFillToday = !todayRecord && !isSunday && inPeriod(todayKey);
  const canClockOut = todayRecord?.status === "HADIR" && !todayRecord.pulang;

  const stats = useMemo(() => {
    const s = { HADIR: 0, SAKIT: 0, IZIN: 0, ALPA: 0 };
    Object.values(records).forEach((r) => {
      if (s[r.status] !== undefined) s[r.status] += 1;
    });
    return s;
  }, [records]);

  const attendancePercent = useMemo(() => {
    if (!periodStart) return 0;
    const end = periodEnd && todayKey > periodEnd ? periodEnd : todayKey;
    const workdays = countWorkdays(periodStart, end);
    if (!workdays) return 0;
    const present = Object.entries(records).filter(
      ([key, r]) => r.status === "HADIR" && key >= periodStart && key <= end
    ).length;
    return Math.min(100, Math.round((present / workdays) * 100));
  }, [records, periodStart, periodEnd, todayKey]);

  const weekDays = useMemo(() => {
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return WEEK_LABELS.map((label, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const key = toKey(d);
      return { label, record: records[key], isToday: key === todayKey };
    });
  }, [now, records, todayKey]);

  const history = useMemo(
    () => Object.entries(records).sort(([a], [b]) => b.localeCompare(a)),
    [records]
  );

  const saveAttendance = useCallback(
    async ({ status, photo, note, jenis, location }) => {
      const cleanNote = (note || "").trim();
      const needNote = NOTE_REQUIRED.includes(status);
      const hasLocation =
        location && Number.isFinite(location.lat) && Number.isFinite(location.lng);

      if (!SELECTABLE.includes(status)) return { ok: false, reason: "invalid" };
      if (status === "HADIR" && !photo) return { ok: false, reason: "photo" };
      if (needNote && !photo) return { ok: false, reason: "proof" };
      if (needNote && cleanNote.length < MIN_NOTE_LENGTH) return { ok: false, reason: "note" };
      if (status === "HADIR" && LOCATION_REQUIRED && !hasLocation) {
        return { ok: false, reason: "location" };
      }
      if (busy.current) {
        return { ok: false, reason: "busy", message: "Sedang memproses, tunggu sebentar." };
      }

      busy.current = true;
      try {
        if (!endpointMissing) {
          const res =
            status === "HADIR"
              ? await api("/api/siswa/absen/masuk", {
                  method: "POST",
                  body: {
                    foto: photo,
                    lat: hasLocation ? location.lat : undefined,
                    lng: hasLocation ? location.lng : undefined,
                    akurasi_m: location?.accuracy ?? undefined,
                  },
                })
              : await api("/api/siswa/izin", {
                  method: "POST",
                  body: {
                    jenis:
                      status === "SAKIT"
                        ? "Sakit"
                        : jenis === "Dispensasi sekolah"
                        ? "Dispensasi"
                        : "Izin",
                    keterangan: cleanNote,
                    foto_bukti: photo,
                  },
                });

          if (res.status === 404) {
            endpointMissing = true;
          } else if (!res.ok) {
            return gagal(res);
          } else {
            await refresh();
            return { ok: true, menitTerlambat: res.data.absensi?.menit_terlambat ?? 0 };
          }
        }

        const jam = now.toTimeString().slice(0, 5);
        const menitTerlambat =
          status === "HADIR" ? hitungTerlambatDariJam(jam, activeSchedule) : 0;
        const next = {
          ...readLocalRecords(),
          [todayKey]: {
            status,
            time: jam,
            photo: photo || undefined,
            note: cleanNote || undefined,
            jenis: status === "IZIN" ? jenis || "Izin" : undefined,
            menitTerlambat: menitTerlambat || undefined,
            location: hasLocation
              ? {
                  lat: location.lat,
                  lng: location.lng,
                  akurasi: location.akurasi ?? location.accuracy ?? null,
                }
              : undefined,
            adaFoto: Boolean(photo),
            verifikasi: "Menunggu",
          },
        };
        writeLocalRecords(next);
        setRawRecords(next);
        return { ok: true, menitTerlambat };
      } finally {
        busy.current = false;
      }
    },
    [refresh, now, todayKey, activeSchedule]
  );

  const saveClockOut = useCallback(
    async ({ early = false, note = "" } = {}) => {
      const cleanNote = note.trim();

      if (!todayRecord || todayRecord.status !== "HADIR") return { ok: false, reason: "noclockin" };
      if (todayRecord.pulang) return { ok: false, reason: "clockedout" };
      if (early && cleanNote.length < MIN_NOTE_LENGTH) return { ok: false, reason: "note" };
      if (busy.current) {
        return { ok: false, reason: "busy", message: "Sedang memproses, tunggu sebentar." };
      }

      busy.current = true;
      try {
        if (!endpointMissing) {
          const res = await api("/api/siswa/absen/pulang", {
            method: "POST",
            body: { alasan: cleanNote || undefined },
          });
          if (res.status === 404) {
            endpointMissing = true;
          } else if (!res.ok) {
            return gagal(res);
          } else {
            await refresh();
            return { ok: true };
          }
        }

        const jam = now.toTimeString().slice(0, 5);
        const current = readLocalRecords();
        const next = {
          ...current,
          [todayKey]: {
            ...current[todayKey],
            pulang: {
              time: jam,
              cepat: early,
              alasan: cleanNote || undefined,
              verifikasi: "Menunggu",
            },
          },
        };
        writeLocalRecords(next);
        setRawRecords(next);
        return { ok: true };
      } finally {
        busy.current = false;
      }
    },
    [todayRecord, refresh, now, todayKey]
  );

  return {
    now,
    records,
    loading,
    refresh,
    todayRecord,
    isSunday,
    canFillToday,
    canClockOut,
    stats,
    attendancePercent,
    weekDays,
    history,
    saveAttendance,
    saveClockOut,
  };
}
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

const mapStatusFromBackend = (row) => {
  const daily = String(row.daily_status || row.status || "").toLowerCase();
  if (daily === "present" || daily === "hadir") return "HADIR";
  if (daily === "sick" || daily === "sakit") return "SAKIT";
  if (daily === "leave" || daily === "permission" || daily === "school_dispensation" || daily === "izin") {
    return "IZIN";
  }
  return "ALPA";
};

export const formatLateDuration = (minutes) => {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  if (total <= 0) return "";
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours > 0 && mins > 0) return `${hours} jam ${mins} menit`;
  if (hours > 0) return `${hours} jam`;
  return `${mins} menit`;
};

const toWibHHMM = (value) => {
  if (!value || typeof value !== "string") return "";
  const trimmed = value.trim();
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) return trimmed.slice(0, 5);
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed
      .toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: "Asia/Jakarta",
      })
      .slice(0, 5);
  }
  return trimmed.length >= 16 ? trimmed.slice(11, 16) : "";
};

const mapVerifikasi = (reviewStatus) => {
  if (reviewStatus === "validated") return "Terverifikasi";
  if (reviewStatus === "rejected") return "Ditolak Mentor";
  if (reviewStatus === "pending") return "Menunggu Verifikasi";
  return "Tercatat";
};

const normalizeAttendancePayload = (payload) => {
  if (!payload) return {};
  if (payload.records && typeof payload.records === "object" && !Array.isArray(payload.records)) {
    return payload.records;
  }
  const rows = Array.isArray(payload.data)
    ? payload.data
    : Array.isArray(payload)
      ? payload
      : [];

  const mapped = {};
  rows.forEach((row) => {
    const key = String(row.local_date || row.date || row.tanggal || "").slice(0, 10);
    if (!key) return;
    const status = mapStatusFromBackend(row);
    const checkInRaw = row.check_in?.timestamp || row.check_in_at || row.time || "";
    const checkOutRaw = row.check_out?.timestamp || row.check_out_at || row.pulang?.time || "";
    const checkInTime = toWibHHMM(checkInRaw);
    const checkOutTime = toWibHHMM(checkOutRaw);

    const lat = row.check_in?.latitude ?? row.check_in_lat ?? row.location?.lat;
    const lng = row.check_in?.longitude ?? row.check_in_lng ?? row.location?.lng;
    const jarakM = row.check_in?.distance_meters ?? row.check_in_distance;
    const location =
      lat != null && lng != null && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
        ? {
            lat: Number(lat),
            lng: Number(lng),
            jarakM: jarakM != null ? Number(jarakM) : undefined,
          }
        : undefined;

    const photo =
      row.photo_url ||
      row.evidence_url ||
      (row.evidence_id ? `/api/files/${row.evidence_id}` : undefined) ||
      row.foto ||
      undefined;

    const outLat = row.check_out?.latitude ?? row.check_out_lat;
    const outLng = row.check_out?.longitude ?? row.check_out_lng;
    const outJarakM = row.check_out?.distance_meters ?? row.check_out_distance;
    const checkOutLocation =
      outLat != null && outLng != null && Number.isFinite(Number(outLat)) && Number.isFinite(Number(outLng))
        ? {
            lat: Number(outLat),
            lng: Number(outLng),
            jarakM: outJarakM != null ? Number(outJarakM) : undefined,
          }
        : undefined;

    const checkOutPhoto =
      row.checkout_photo_url ||
      (row.checkout_evidence_id ? `/api/files/${row.checkout_evidence_id}` : undefined) ||
      row.pulang?.photo ||
      undefined;

    mapped[key] = {
      id: row.id,
      status,
      time: checkInTime,
      menitTerlambat: row.late_minutes ?? row.menit_terlambat ?? undefined,
      note: row.reason || row.note || row.mentor_note || "",
      photo,
      adaFoto: Boolean(photo || row.evidence_id),
      location,
      verifikasi: mapVerifikasi(row.review_status),
      pulang: checkOutTime
        ? {
            time: checkOutTime,
            cepat: Boolean(row.early_leave_requested || row.pulang?.cepat),
            telat: row.checkout_status === "late_attend" || Boolean(row.is_checkout_late),
            menitTelat: Number(row.checkout_late_minutes ?? row.check_out?.late_minutes ?? 0),
            alasan: row.early_leave_reason || row.pulang?.alasan || "",
            photo: checkOutPhoto,
            location: checkOutLocation,
          }
        : undefined,
    };
  });
  return mapped;
};

export default function useAttendance({ schedule: scheduleProp, penempatan: penempatanProp, office: officeProp } = {}) {
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 60000);
    return () => clearInterval(id);
  }, []);

  const [rawRecords, setRawRecords] = useState(() => {
    try {
      const raw = sessionStorage.getItem("sipkl_cache_attendance");
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  });
  const [loading, setLoading] = useState(() => Boolean(getToken()));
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

  const refresh = useCallback(async (force = false) => {
    if (!getToken()) {
      setRawRecords({});
      setLoading(false);
      return;
    }

    const tsKey = "sipkl_attendance_refresh_ts";
    const nowTs = Date.now();
    if (!force) {
      try {
        const lastTs = Number(sessionStorage.getItem(tsKey) || 0);
        const cachedRaw = sessionStorage.getItem("sipkl_cache_attendance");
        if (lastTs && nowTs - lastTs < 3000 && cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            setRawRecords(parsed);
            setLoading(false);
            return;
          }
        }
        sessionStorage.setItem(tsKey, String(nowTs));
      } catch {}
    }

    if (window.__sipklAttendanceRefreshPromise) {
      await window.__sipklAttendanceRefreshPromise;
      try {
        const cachedRaw = sessionStorage.getItem("sipkl_cache_attendance");
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            setRawRecords(parsed);
          }
        }
      } catch {}
      setLoading(false);
      return;
    }

    window.__sipklAttendanceRefreshPromise = (async () => {
      try {
        const [attRes, leaveRes, earlyRes] = await Promise.all([
          api("/api/student/attendance"),
          api("/api/student/leave-requests"),
          api("/api/student/early-leave-requests"),
        ]);

        if (attRes.ok) {
          const normalized = normalizeAttendancePayload(attRes.data);

          if (leaveRes.ok) {
            const leaveRows = Array.isArray(leaveRes.data?.data) ? leaveRes.data.data : [];
            leaveRows.forEach((lv) => {
              const key = String(lv.local_date || "").slice(0, 10);
              if (!key || lv.status === "rejected") return;
              if (normalized[key] && normalized[key].status === "HADIR") return;

              const st = lv.category === "sick" ? "SAKIT" : "IZIN";
              const jenisLabel =
                lv.category === "school_dispensation"
                  ? "Dispensasi sekolah"
                  : lv.category === "permission"
                    ? "Izin keperluan"
                    : undefined;
              const photo =
                lv.evidence?.url ||
                (lv.evidence_id ? `/api/files/${lv.evidence_id}` : undefined);

              normalized[key] = {
                ...(normalized[key] || {}),
                leaveId: lv.id,
                status: st,
                jenis: jenisLabel,
                time: normalized[key]?.time || "",
                note: lv.reason || normalized[key]?.note || "",
                photo: photo || normalized[key]?.photo,
                adaFoto: Boolean(photo || lv.evidence_id),
                verifikasi:
                  lv.status === "approved"
                    ? "Disetujui Mentor"
                    : "Menunggu Verifikasi Mentor",
              };
            });
          }

          if (earlyRes.ok) {
            const earlyRows = Array.isArray(earlyRes.data?.data) ? earlyRes.data.data : [];
            earlyRows.forEach((el) => {
              const key = String(el.date || "").slice(0, 10);
              if (!key || !normalized[key]) return;
              normalized[key].earlyLeave = {
                id: el.id,
                status: el.status,
                requestedTime: el.requested_time,
                reason: el.reason,
              };
            });
          }

          try { sessionStorage.setItem("sipkl_cache_attendance", JSON.stringify(normalized)); } catch {}
        }
      } finally {
        window.__sipklAttendanceRefreshPromise = null;
      }
    })();

    await window.__sipklAttendanceRefreshPromise;
    try {
      const cachedRaw = sessionStorage.getItem("sipkl_cache_attendance");
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          setRawRecords(parsed);
        }
      }
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const todayKey = toKey(now);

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
      const autoNote =
          rec.status === "HADIR" && !rec.note
            ? [
                !rec.time && rec.pulang?.time
                  ? "Lupa absen masuk (hanya absen pulang)"
                  : computedLate > 0
                    ? `Hadir terlambat ${formatLateDuration(computedLate)}`
                    : "Hadir tepat waktu",
                rec.location?.jarakM != null && rec.location.jarakM > 100
                  ? `di luar radius kantor (${rec.location.jarakM} m)`
                  : !rec.time && rec.pulang?.location?.jarakM != null && rec.pulang.location.jarakM > 100
                    ? `pulang di luar radius kantor (${rec.pulang.location.jarakM} m)`
                    : "",
              ]
                .filter(Boolean)
                .join(" • ")
            : rec.note;

      merged[key] = {
        ...rec,
        note: autoNote,
        photo: rec.photo || rec.foto || rec.foto_url || rec.foto_bukti || undefined,
        menitTerlambat: computedLate > 0 ? computedLate : undefined,
      };
    });

    if (!periodStart || periodStart >= todayKey) return merged;

    const [y, m, day] = todayKey.split("-").map(Number);
    const yesterday = new Date(y, (m || 1) - 1, (day || 1) - 1);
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
  }, [rawRecords, activeSchedule, periodStart, periodEnd, todayKey]);

  const inPeriod = (key) =>
    (!periodStart || key >= periodStart) && (!periodEnd || key <= periodEnd);

  const todayRecord = records[todayKey];
  const isSunday = now.getDay() === 0;
  const canFillToday = !todayRecord && !isSunday && inPeriod(todayKey);
  const canClockOut =
    !isSunday &&
    inPeriod(todayKey) &&
    (!todayRecord || (todayRecord.status === "HADIR" && !todayRecord.pulang));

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
        if (status === "HADIR") {
          const fd = new FormData();
          fd.append("local_date", todayKey);
          const currentOffice = typeof office !== "undefined" ? office : null;
          const fallbackLat = Number.isFinite(Number(currentOffice?.lat)) ? Number(currentOffice.lat) : 0.507068;
          const fallbackLng = Number.isFinite(Number(currentOffice?.lng)) ? Number(currentOffice.lng) : 101.447779;
          fd.append("latitude", String(hasLocation ? location.lat : fallbackLat));
          fd.append("longitude", String(hasLocation ? location.lng : fallbackLng));
          if (location?.accuracy !== undefined && location?.accuracy !== null) {
            fd.append("accuracy_m", String(location.accuracy));
          }
          if (photo instanceof File || photo instanceof Blob) {
            const filename = photo instanceof File && photo.name ? photo.name : "checkin.jpg";
            fd.append("photo", photo, filename);
          } else if (typeof photo === "string" && photo.startsWith("data:")) {
            const [meta, b64] = photo.split(",");
            const mimeMatch = /data:([^;]+);base64/.exec(meta || "");
            const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
            const bin = atob(b64 || "");
            const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            const ext = mime.split("/")[1] || "jpg";
            fd.append("photo", new Blob([arr], { type: mime }), `checkin.${ext}`);
          } else if (photo !== undefined && photo !== null) {
            fd.append("photo", photo);
          }

          const res = await api("/api/student/attendance/check-in", {
            method: "POST",
            body: fd,
          });
          if (!res.ok) return gagal(res);
          await refresh(true);
          return {
            ok: true,
            menitTerlambat: res.data?.data?.late_minutes ?? res.data?.absensi?.menit_terlambat ?? 0,
          };
        }

        const category =
          status === "SAKIT"
            ? "sick"
            : jenis === "Dispensasi sekolah"
              ? "school_dispensation"
              : "permission";

        const fd = new FormData();
        fd.append("local_date", todayKey);
        fd.append("category", category);
        fd.append("reason", cleanNote);

        if (photo instanceof File || photo instanceof Blob) {
          const filename = photo instanceof File && photo.name ? photo.name : "evidence.jpg";
          fd.append("evidence", photo, filename);
        } else if (typeof photo === "string" && photo.startsWith("data:")) {
          const [meta, b64] = photo.split(",");
          const mimeMatch = /data:([^;]+);base64/.exec(meta || "");
          const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
          const bin = atob(b64 || "");
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          const ext = mime.split("/")[1] || "jpg";
          fd.append("evidence", new Blob([arr], { type: mime }), `evidence.${ext}`);
        }

        const res = await api("/api/student/leave-requests", {
          method: "POST",
          body: fd,
        });
        if (!res.ok) return gagal(res);
        await refresh(true);
        return { ok: true, menitTerlambat: 0 };
      } finally {
        busy.current = false;
      }
    },
    [refresh, todayKey, officeProp]
  );

  const saveClockOut = useCallback(
    async ({ early = false, note = "", photo = null, location = null } = {}) => {
      const cleanNote = note.trim();

      if (todayRecord && todayRecord.status !== "HADIR") {
        return { ok: false, reason: "noclockin", message: "Tidak dapat absen pulang pada status absensi hari ini." };
      }
      if (todayRecord?.pulang) return { ok: false, reason: "clockedout" };
      if (early && cleanNote.length < MIN_NOTE_LENGTH) return { ok: false, reason: "note" };
      if (!early && !photo) return { ok: false, reason: "photo" };
      if (busy.current) {
        return { ok: false, reason: "busy", message: "Sedang memproses, tunggu sebentar." };
      }

      busy.current = true;
      try {
        const attendanceId = todayRecord?.id ?? null;
      if (early && !attendanceId) {
        return { ok: false, reason: "noclockin", message: "Pengajuan pulang cepat memerlukan absen masuk terlebih dahulu." };
      }

        if (early) {
          const requestedTime = serverNow()
            .toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
              hourCycle: "h23",
              timeZone: "Asia/Jakarta",
            })
            .slice(0, 5);

          const res = await api(`/api/student/attendance/${attendanceId}/early-leave`, {
            method: "POST",
            body: {
              requested_time: requestedTime,
              reason: cleanNote,
            },
          });
          if (!res.ok) return gagal(res);
          await refresh(true);
          return { ok: true, early: true };
        }

        const hasLoc =
          location && Number.isFinite(Number(location.lat)) && Number.isFinite(Number(location.lng));
        const fallbackLat = Number.isFinite(Number(officeProp?.lat)) ? Number(officeProp.lat) : 0.507068;
        const fallbackLng = Number.isFinite(Number(officeProp?.lng)) ? Number(officeProp.lng) : 101.447779;

        const fd = new FormData();
        fd.append("latitude", String(hasLoc ? location.lat : fallbackLat));
        fd.append("longitude", String(hasLoc ? location.lng : fallbackLng));

        if (photo instanceof File || photo instanceof Blob) {
          const filename = photo instanceof File && photo.name ? photo.name : "checkout.jpg";
          fd.append("photo", photo, filename);
        } else if (typeof photo === "string" && photo.startsWith("data:")) {
          const [meta, b64] = photo.split(",");
          const mimeMatch = /data:([^;]+);base64/.exec(meta || "");
          const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
          const bin = atob(b64 || "");
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          const ext = mime.split("/")[1] || "jpg";
          fd.append("photo", new Blob([arr], { type: mime }), `checkout.${ext}`);
        }

        const endpoint = attendanceId
        ? `/api/student/attendance/${attendanceId}/check-out`
        : "/api/student/attendance/check-out";
      const res = await api(endpoint, {
          method: "POST",
          body: fd,
        });
        if (!res.ok) return gagal(res);
        await refresh(true);
        return { ok: true };
      } finally {
        busy.current = false;
      }
    },
    [todayRecord, refresh, officeProp]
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

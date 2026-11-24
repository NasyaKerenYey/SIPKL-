import { useCallback, useMemo, useState, useEffect } from "react";
import {
  MIN_NOTE_LENGTH, NOTE_REQUIRED, SELECTABLE, STORAGE_KEY,
  WEEK_LABELS, formatTime, toKey,
} from "../utils/attendance";

const loadRecords = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export default function useAttendance() {
  // Tanggal real-time (di-refresh tiap menit supaya ganti hari otomatis)
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  // { "2026-11-07": { status, time, photo?, note? } }
  const [records, setRecords] = useState(loadRecords);

  const todayKey = toKey(now);
  const todayRecord = records[todayKey];
  const isSunday = now.getDay() === 0;
  const canFillToday = !todayRecord && !isSunday;

  const stats = useMemo(() => {
    const s = { HADIR: 0, SAKIT: 0, IZIN: 0, ALPA: 0 };
    Object.values(records).forEach((r) => {
      if (s[r.status] !== undefined) s[r.status] += 1;
    });
    return s;
  }, [records]);

  const totalRecords = Object.values(stats).reduce((a, b) => a + b, 0);
  const attendancePercent = totalRecords ? Math.round((stats.HADIR / totalRecords) * 100) : 0;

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

  // Aturan: 1 hari 1 kali isi, tidak bisa diubah, Minggu libur,
  // HADIR wajib foto, SAKIT/IZIN wajib keterangan.
  // Mengembalikan { ok, reason } supaya tiap halaman bebas menampilkan feedback.
  const saveAttendance = useCallback(
    ({ status, photo, note }) => {
      const d = new Date();
      const key = toKey(d);
      const cleanNote = (note || "").trim();

      if (!SELECTABLE.includes(status)) return { ok: false, reason: "invalid" };
      if (d.getDay() === 0) return { ok: false, reason: "sunday" };
      if (records[key]) return { ok: false, reason: "filled" };
      if (status === "HADIR" && !photo) return { ok: false, reason: "photo" };
      if (NOTE_REQUIRED.includes(status) && cleanNote.length < MIN_NOTE_LENGTH) {
        return { ok: false, reason: "note" };
      }

      const record = {
        status,
        time: formatTime(d),
        ...(photo ? { photo } : {}),
        ...(cleanNote ? { note: cleanNote } : {}),
      };
      const next = { ...records, [key]: record };

      // Tulis ke storage dulu: kalau penuh, jangan ubah state
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        return { ok: false, reason: "storage" };
      }
      setRecords(next);
      return { ok: true };
    },
    [records]
  );

  return {
    now, records, todayRecord, isSunday, canFillToday,
    stats, attendancePercent, weekDays, history, saveAttendance,
  };
}
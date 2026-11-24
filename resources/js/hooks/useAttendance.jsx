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
import { LOCATION_REQUIRED, countWorkdays } from "../utils/attendanceRules";
import { api, getToken } from "../utils/api";

const inPeriod = (key) =>
  (!PKL?.mulai || key >= PKL.mulai) && (!PKL?.selesai || key <= PKL.selesai);

// Ubah respons gagal dari server jadi hasil yang dipahami halaman.
// 409 = sudah diisi, supaya modal bisa menutup sendiri.
const gagal = (res) => ({
  ok: false,
  reason: res.status === 409 ? "filled" : "server",
  message: res.data?.message ?? "Gagal menghubungi server.",
});

/**
 * Bentuk record (kunci = tanggal "YYYY-MM-DD"), sama persis dengan yang dikirim
 * GET /api/siswa/absensi:
 *   { status, time, note?, jenis?, terlambat?, menitTerlambat?, lokasi?, jarakM?,
 *     diLuarRadius?, verifikasi?, adaFoto?, pulang?: { time, cepat?, alasan?, verifikasi? } }
 */
export default function useAttendance() {
  // Waktu acuan untuk tampilan (diperbarui tiap menit). Keputusan resmi tetap di server.
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 60000);
    return () => clearInterval(id);
  }, []);

  const [records, setRecords] = useState({});
  const [loading, setLoading] = useState(() => Boolean(getToken()));
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (!getToken()) return;
    const res = await api("/api/siswa/absensi");
    if (res.ok) setRecords(res.data.records ?? {});
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const todayKey = toKey(now);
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
    const end = PKL?.selesai && todayKey > PKL.selesai ? PKL.selesai : todayKey;
    const workdays = countWorkdays(PKL?.mulai, end);
    if (!workdays) return 0;
    const present = Object.entries(records).filter(
      ([key, r]) => r.status === "HADIR" && key >= PKL.mulai && key <= end
    ).length;
    return Math.min(100, Math.round((present / workdays) * 100));
  }, [records, todayKey]);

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

  // Absen masuk (HADIR) atau pengajuan SAKIT/IZIN. Mengembalikan Promise<{ ok, reason, message? }>.
  // Pengecekan di sini hanya untuk kenyamanan; yang menentukan tetap server.
  const saveAttendance = useCallback(
    async ({ status, photo, note, jenis, location }) => {
      const cleanNote = (note || "").trim();
      const needNote = NOTE_REQUIRED.includes(status);
      const hasLocation =
        location && Number.isFinite(location.lat) && Number.isFinite(location.lng);

      if (!SELECTABLE.includes(status)) return { ok: false, reason: "invalid" };
      if (status === "HADIR" && !photo) return { ok: false, reason: "photo" };
      if (needNote && !photo) return { ok: false, reason: "proof" }; // bukti wajib (2.5)
      if (needNote && cleanNote.length < MIN_NOTE_LENGTH) return { ok: false, reason: "note" };
      if (status === "HADIR" && LOCATION_REQUIRED && !hasLocation) {
        return { ok: false, reason: "location" };
      }
      if (busy.current) {
        return { ok: false, reason: "busy", message: "Sedang memproses, tunggu sebentar." };
      }

      busy.current = true;
      try {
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

        if (!res.ok) return gagal(res);
        await refresh();
        return { ok: true, menitTerlambat: res.data.absensi?.menit_terlambat ?? 0 };
      } finally {
        busy.current = false;
      }
    },
    [refresh]
  );

  // Absen pulang. Server yang memutuskan apakah ini pulang cepat (dari jam server),
  // dan menolak kalau jurnal hari ini belum ada (2.6).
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
        const res = await api("/api/siswa/absen/pulang", {
          method: "POST",
          body: { alasan: cleanNote || undefined },
        });
        if (!res.ok) return gagal(res);
        await refresh();
        return { ok: true };
      } finally {
        busy.current = false;
      }
    },
    [todayRecord, refresh]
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
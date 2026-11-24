import React, { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { PKL } from "../../utils/profile";

/* ============================== KONFIGURASI ============================== */

// Hari kosong di masa lalu dianggap Alpa? Spesifikasi 2.4 menyebut auto-Alpa jam 23:59,
// tapi itu tugas server. Selama belum ada server dan hari libur kantor, biarkan false
// supaya hari libur atau hari tanpa data tidak salah tertulis Alpa.
const ALPA_OTOMATIS = false;

// Status absensi (spesifikasi 2.4 sampai 2.7). `column` = kolom ringkasan tempat status dihitung.
// Pulang cepat dan lupa absen pulang tetap terhitung hadir (2.6 dan 2.7).
const STATUS_META = {
  hadir: { label: "Hadir", code: "H", cell: "bg-emerald-100 text-emerald-800", present: true, column: "hadir" },
  "pulang cepat": { label: "Hadir (Pulang Cepat)", code: "PC", cell: "bg-emerald-100 text-emerald-800", present: true, column: "hadir" },
  terlambat: { label: "Terlambat", code: "T", cell: "bg-orange-100 text-orange-800", present: true, column: "terlambat" },
  izin: { label: "Izin", code: "I", cell: "bg-sky-100 text-sky-800", present: false, column: "izin" },
  sakit: { label: "Sakit", code: "S", cell: "bg-yellow-100 text-yellow-800", present: false, column: "sakit" },
  alpa: { label: "Alpa", code: "A", cell: "bg-rose-100 text-rose-800", present: false, column: "alpa" },
};

const COLUMNS = [
  ["hadir", "Hadir"],
  ["terlambat", "Terlambat"],
  ["izin", "Izin"],
  ["sakit", "Sakit"],
  ["alpa", "Alpa"],
];

const DAY_HEADERS = ["SEN", "SEL", "RAB", "KAM", "JUM", "SAB", "MIN"];

/* ============================== HELPER ============================== */

const pad = (n) => String(n).padStart(2, "0");
const todayISO = () => new Date().toLocaleDateString("sv-SE");

// Terima "YYYY-MM-DD", string tanggal lain, timestamp, atau Date -> "YYYY-MM-DD" (waktu lokal)
const toISODate = (v) => {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("sv-SE");
};

// Sesuaikan kalau record di useAttendance memakai nama field lain
const recordDate = (r) =>
  toISODate(r.tanggal ?? r.date ?? r.dateISO ?? r.iso ?? r.createdAt ?? r.timestamp);

const normalizeStatus = (raw) => {
  if (!raw) return null;
  const s = String(raw).toLowerCase().replace(/\s+/g, " ").trim();
  if (s === "alpha") return "alpa";
  if (s.startsWith("dispensasi")) return "izin"; // dispensasi digabung ke Izin
  if (s.includes("pulang cepat")) return "pulang cepat";
  return STATUS_META[s] ? s : null;
};

const formatTanggal = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const emptyCounts = () => ({ hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpa: 0});

const percent = (present, workdays) =>
  workdays > 0 ? Math.min(100, Math.round((present / workdays) * 100)) : null;

// Status tampilan sebuah hari. Status di record tetap HADIR/SAKIT/IZIN, penanda tambahannya
// (terlambat, jenis izin, pulang cepat) dibaca di sini.
// Dispensasi tampil sebagai I, tapi dikenali supaya tooltip bisa menyebutnya
const isDispensasi = (rec) =>
  /dispensasi/i.test(String(rec.status ?? "")) ||
  /dispensasi/i.test(String(rec.jenis ?? rec.jenisIzin ?? ""));

// Huruf di kotak. Pulang cepat menang atas terlambat (2.6); menit terlambatnya tetap ada di tooltip.
const resolveKey = (rec) => {
  const base = normalizeStatus(rec.status);
  if (base === "hadir") {
    if (rec.pulang?.cepat) return "pulang cepat";
    if (rec.terlambat) return "terlambat";
  }
  return base;
};

// Susun data per bulan dari tanggal mulai sampai selesai PKL
function buildMonths(records, today) {
  const start = PKL?.mulai;
  const end = PKL?.selesai;
  if (!start || !end || start > end) return [];

  // useAttendance.history berisi pasangan [tanggal, record]; bentuk objek biasa juga diterima
  const byDate = new Map();
  records.forEach((r) => {
    const [date, rec] = Array.isArray(r) ? r : [recordDate(r), r];
    const d = toISODate(date);
    if (d && rec) byDate.set(d, rec);
  });

  const [sy, sm] = start.split("-").map(Number);
  const [ey, em] = end.split("-").map(Number);
  const months = [];

  let y = sy;
  let m = sm;
  while (y < ey || (y === ey && m <= em)) {
    const total = new Date(y, m, 0).getDate();
    const counts = emptyCounts();
    const days = [];
    let workdays = 0;
    let presentDays = 0;

    for (let d = 1; d <= total; d += 1) {
      const iso = `${y}-${pad(m)}-${pad(d)}`;
      const dow = new Date(y, m - 1, d).getDay(); // 0 = Minggu

      if (iso < start || iso > end) {
        days.push({ d, kind: "luar" });
        continue;
      }
      if (iso > today) {
        days.push({ d, kind: dow === 0 ? "libur" : "depan" });
        continue;
      }

      const rec = byDate.get(iso);
      if (!rec && dow === 0) {
        days.push({ d, kind: "libur" });
        continue;
      }

      workdays += 1;
      let key = rec ? resolveKey(rec) : ALPA_OTOMATIS ? "alpa" : null;

      if (key) {
               const meta = STATUS_META[key];
        // Hari terlambat yang juga pulang cepat: huruf PC, tapi tetap dihitung di kolom Terlambat
        const kolom = rec?.terlambat && meta.present ? "terlambat" : meta.column;
        counts[kolom] += 1;
        if (meta.present) presentDays += 1;
        days.push({
          d,
          kind: "status",
          key,
          menit: rec?.menitTerlambat ?? 0,
          flag: Boolean(rec?.diLuarRadius ?? rec?.outOfRadius),
          dispen: isDispensasi(rec),
          pulangCepat: Boolean(rec?.pulang?.cepat),
          alasanPC: rec?.pulang?.alasan ?? "",
          statusPC: rec?.pulang?.verifikasi ?? "",
        });
      } else {
        days.push({ d, kind: rec ? "tidakdikenal" : "kosong" });
      }
    }

    months.push({
      key: `${y}-${pad(m)}`,
      year: y,
      month: m,
      label: new Date(y, m - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" }),
      days,
      counts,
      workdays,
      presentDays,
    });

    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return months;
}

/* ============================== KOMPONEN ============================== */

function DayCell({ day, monthLabel }) {
  const base = "relative aspect-square rounded-lg flex flex-col items-center justify-center text-[10px] leading-tight";

  if (day.kind === "status") {
        const meta = STATUS_META[day.key];
    const info = [
      `${day.d} ${monthLabel}: ${day.dispen ? "Izin (Dispensasi sekolah)" : meta.label}`,
      day.menit ? `terlambat ${day.menit} menit` : null,
      day.pulangCepat && day.statusPC ? `persetujuan pulang cepat: ${day.statusPC}` : null,
      day.pulangCepat && day.alasanPC ? `alasan: ${day.alasanPC}` : null,
      day.flag ? "di luar radius" : null,
    ]
      .filter(Boolean)
      .join(", ");
    return (
      <li className={`${base} ${meta.cell} font-bold`} title={info}>
        
        <span>{day.d}</span>
        <span className="text-[9px] font-black">{meta.code}</span>
        {day.flag && (
          <span
            className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-amber-500"
            aria-label="Di luar radius"
          />
        )}
      </li>
    );
  }

  const style =
    day.kind === "kosong"
      ? "border border-dashed border-slate-300 text-slate-500"
      : day.kind === "tidakdikenal"
      ? "border border-slate-300 text-slate-500"
      : day.kind === "luar"
      ? "text-slate-200"
      : "bg-slate-50 text-slate-300"; // libur dan hari yang belum tiba

  return (
    <li
      className={`${base} ${style}`}
      title={
        day.kind === "kosong"
          ? `${day.d} ${monthLabel}: belum diisi`
          : day.kind === "libur"
          ? `${day.d} ${monthLabel}: libur`
          : undefined
      }
    >
      <span>{day.d}</span>
      {day.kind === "kosong" && <span className="text-[9px]">–</span>}
    </li>
  );
}

function MonthCalendar({ month }) {
  // Kalender dimulai hari Senin
  const offset = (new Date(month.year, month.month - 1, 1).getDay() + 6) % 7;

  return (
    <div className="max-w-md">
      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold text-slate-400 mb-1.5" aria-hidden="true">
        {DAY_HEADERS.map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
      <ol className="grid grid-cols-7 gap-1.5" aria-label={`Kehadiran ${month.label}`}>
        {Array.from({ length: offset }, (_, i) => `pad-${month.key}-${i}`).map((id) => (
          <li key={id} aria-hidden="true" />
        ))}
        {month.days.map((day) => (
          <DayCell key={day.d} day={day} monthLabel={month.label} />
        ))}
      </ol>
    </div>
  );
}

function PercentCell({ value }) {
  if (value === null) return <span className="text-slate-300">–</span>;
  return (
    <div className="flex items-center justify-center gap-2">
      <div className="h-1.5 w-12 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
        <div className="h-full bg-emerald-500" style={{ width: `${value}%` }} />
      </div>
      <span className="font-bold text-slate-800 w-9 text-right">{value}%</span>
    </div>
  );
}

function Count({ value, danger = false }) {
  if (!value) return <span className="text-slate-300">0</span>;
  return <span className={danger ? "font-bold text-rose-600" : "font-semibold text-slate-800"}>{value}</span>;
}

function AttendanceMonthlyTable({ history = [] }) {
  const months = useMemo(() => buildMonths(history, todayISO()), [history]);
  const [openKey, setOpenKey] = useState(() => todayISO().slice(0, 7));

  const totals = useMemo(() => {
    const t = { counts: emptyCounts(), workdays: 0, presentDays: 0 };
    months.forEach((m) => {
      COLUMNS.forEach(([k]) => {
        t.counts[k] += m.counts[k];
      });
      t.workdays += m.workdays;
      t.presentDays += m.presentDays;
    });
    return t;
  }, [months]);

  const hasFlag = months.some((m) => m.days.some((d) => d.flag));

  return (
    <section
      aria-labelledby="rekap-absensi-title"
      className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 space-y-4"
    >
      <header>
        <h2 id="rekap-absensi-title" className="text-sm sm:text-base font-bold text-slate-900">
          Rekap Absensi per Bulan
        </h2>
        {months.length > 0 && (
          <p className="text-xs text-slate-500 mt-1">
            Periode PKL {formatTanggal(PKL.mulai)} sampai {formatTanggal(PKL.selesai)}
          </p>
        )}
      </header>

      {months.length === 0 ? (
        <p className="text-xs text-slate-500">
          Periode PKL belum tersedia, jadi rekap belum bisa ditampilkan.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-xs">
              <thead>
                <tr className="text-slate-500 border-b border-slate-100">
                  <th scope="col" className="text-left font-bold py-2 pr-3">Bulan</th>
                  {COLUMNS.map(([k, label]) => (
                    <th key={k} scope="col" className="text-center font-bold py-2 px-2">
                      {label}
                    </th>
                  ))}
                  <th scope="col" className="text-center font-bold py-2 pl-3">Kehadiran</th>
                </tr>
              </thead>

              <tbody>
                {months.map((m) => {
                  const open = openKey === m.key;
                  return (
                    <React.Fragment key={m.key}>
                      <tr className="border-b border-slate-100">
                        <th scope="row" className="text-left py-2.5 pr-3 font-semibold text-slate-800">
                          <button
                            type="button"
                            onClick={() => setOpenKey(open ? null : m.key)}
                            aria-expanded={open}
                            aria-controls={`kalender-${m.key}`}
                            className="flex items-center gap-1.5 cursor-pointer hover:text-emerald-700"
                          >
                            <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
                            {m.label}
                          </button>
                        </th>
                        {COLUMNS.map(([k]) => (
                          <td key={k} className="text-center py-2.5 px-2">
                            <Count value={m.counts[k]} danger={k === "alpa"} />
                          </td>
                        ))}
                        <td className="py-2.5 pl-3">
                          <PercentCell value={percent(m.presentDays, m.workdays)} />
                        </td>
                      </tr>

                      {open && (
                        <tr id={`kalender-${m.key}`} className="border-b border-slate-100 bg-slate-50/60">
                          <td colSpan={COLUMNS.length + 2} className="p-4">
                            <MonthCalendar month={m} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>

              <tfoot>
                <tr className="font-bold text-slate-900">
                  <th scope="row" className="text-left py-3 pr-3">Total</th>
                  {COLUMNS.map(([k]) => (
                    <td key={k} className="text-center py-3 px-2">
                      {totals.counts[k]}
                    </td>
                  ))}
                  <td className="py-3 pl-3">
                    <PercentCell value={percent(totals.presentDays, totals.workdays)} />
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* LEGENDA */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-600">
              {Object.values(STATUS_META).map((meta) => (
                <li key={meta.code} className="flex items-center gap-1.5">
                  <span className={`px-1.5 py-0.5 rounded font-black text-[10px] ${meta.cell}`}>{meta.code}</span>
                  {meta.label}
                </li>
              ))}
              <li className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded border border-dashed border-slate-300 text-[10px] text-slate-500">–</span>
                Belum diisi
              </li>
              {hasFlag && (
                <li className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Di luar radius
                </li>
              )}
            </ul>
            <p className="text-[11px] text-slate-400">
              Kehadiran dihitung dari hari hadir (termasuk terlambat) dibanding hari kerja yang sudah
              berlalu. Hari Minggu tidak dihitung.
            </p>
          </div>
        </>
      )}
    </section>
  );
}

export default AttendanceMonthlyTable;
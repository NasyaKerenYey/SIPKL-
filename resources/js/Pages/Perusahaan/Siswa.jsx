import { useEffect, useMemo, useState } from "react";
import { Link } from "@inertiajs/react";
import {
  Bell,
  ChevronDown,
  Search,
  X,
} from "lucide-react";
import SidebarPerusahaan from "../../component/layout/SidebarPerusahaan";
import StatusBadge from "../../component/layout/StatusBadge";

const students = [
  {
    id: 1,
    name: "Daniella Zeina",
    initials: "DZ",
    nisn: "0091287234",
    className: "XII PPLG 1",
    program: "PPLG",
    period: "1 Okt – 31 Des 2026",
    fullPeriod: "1 Oktober – 31 Desember 2026",
    mentor: "Erlina Baharuddin",
    mentorFullName: "Erlina Baharuddin, S.Kom",
    letter: "421.5/108/SMKN1-PKL/2026",
    status: "Aktif",
    statusVariant: "active",
  },
  {
    id: 2,
    name: "Nasyava Ivana",
    initials: "NI",
    nisn: "0098756123",
    program: "PPLG",
    period: "1 Okt – 31 Des 2026",
    fullPeriod: "1 Oktober – 31 Desember 2026",
    mentor: "Erlina Baharuddin",
    mentorFullName: "Erlina Baharuddin, S.Kom",
    status: "Aktif",
    statusVariant: "active",
  },
  {
    id: 3,
    name: "Raka Aditya",
    initials: "RA",
    nisn: "0094518290",
    program: "PPLG",
    period: "5 Jan – 31 Mar 2027",
    fullPeriod: "5 Januari – 31 Maret 2027",
    mentor: "Hendra Wijaya",
    mentorFullName: "Hendra Wijaya",
    status: "Menunggu",
    statusVariant: "waiting",
  },
  {
    id: 4,
    name: "Fajar Pratama",
    initials: "FP",
    nisn: "0093174621",
    program: "TJKT",
    period: "1 Jul – 30 Sep 2026",
    fullPeriod: "1 Juli – 30 September 2026",
    mentor: "Siti Rahmawati",
    mentorFullName: "Siti Rahmawati",
    status: "Berakhir",
    statusVariant: "ended",
  },
  {
    id: 5,
    name: "Bagas Saputra",
    initials: "BS",
    nisn: "0092184410",
    program: "TJKT",
    period: "1 Okt – 31 Des 2026",
    fullPeriod: "1 Oktober – 31 Desember 2026",
    mentor: "Hendra Wijaya",
    mentorFullName: "Hendra Wijaya",
    status: "Nonaktif",
    statusVariant: "inactive",
  },
];

const companyAddress =
  "PT Netviro · Jl. Tamtama No. 38 D, Labuh Baru Tim., Payung Sekaki, Kota Pekanbaru, Riau 28292";

function SearchField({ value, onChange, className = "" }) {
  return (
    <label
      className={`flex h-10 min-w-0 items-center gap-2.5 rounded-md bg-[#F5F7F6] px-3 ${className}`}
    >
      <Search
        className="h-[15px] w-[15px] shrink-0 text-[#8B9891]"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Cari nama atau NISN..."
        aria-label="Cari nama atau NISN"
        className="min-w-0 flex-1 bg-transparent text-xs text-[#131C18] outline-none placeholder:text-[#8B9891]"
      />
    </label>
  );
}

function StudentAvatar({ student, className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F5EE] text-[11px] font-semibold text-[#15683E] ${className}`}
    >
      {student.initials}
    </div>
  );
}

function StudentStatus({ student }) {
  return (
    <StatusBadge variant={student.statusVariant}>{student.status}</StatusBadge>
  );
}

function StatusFilter({ value, onChange }) {
  return (
    <label className="relative flex h-10 w-full sm:w-[190px]">
      <span className="sr-only">Filter status penempatan</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-full w-full appearance-none rounded-md border border-[#DCE3DF] bg-white px-3 pr-9 text-xs text-[#131C18] outline-none transition-colors focus:border-[#14452F] focus:ring-2 focus:ring-[#14452F]/10"
      >
        <option value="Semua">Status: Semua</option>
        <option value="Aktif">Status: Aktif</option>
        <option value="Menunggu">Status: Menunggu</option>
        <option value="Berakhir">Status: Berakhir</option>
        <option value="Nonaktif">Status: Nonaktif</option>
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9891]"
        aria-hidden="true"
      />
    </label>
  );
}

function StudentCard({ student, onOpenDetails }) {
  return (
    <article className="flex flex-col gap-3 border-b border-[#EAEFED] py-4 last:border-b-0 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <StudentAvatar student={student} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-[13px] font-semibold text-[#131C18]">
              {student.name}
            </h3>
            <span className="text-xs text-[#8B9891]" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-[#5A6962]">
              {student.program} · {student.nisn}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-5 text-[#8B9891] sm:text-xs">
            {student.period} · Pembimbing: {student.mentor}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 pl-12 sm:justify-end sm:pl-0">
        <StudentStatus student={student} />
        <button
          type="button"
          onClick={() => onOpenDetails(student)}
          className="inline-flex min-h-8 items-center rounded-md px-2 text-xs font-semibold text-[#14452F] transition-colors hover:bg-[#E8F5EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
        >
          Detail
        </button>
      </div>
    </article>
  );
}

function StudentTable({ students: listedStudents, onOpenDetails }) {
  return (
    <div className="hidden overflow-hidden rounded-lg border border-[#EAEFED] xl:block">
      <div className="grid grid-cols-[250px_90px_170px_190px_110px_1fr] items-center gap-4 bg-[#F9FAF9] px-4 py-3">
        {["SISWA", "JURUSAN", "PERIODE", "GURU PEMBIMBING", "STATUS", "AKSI"].map(
          (heading) => (
            <span
              key={heading}
              className="text-[10px] font-semibold tracking-[0.06em] text-[#8B9891]"
            >
              {heading}
            </span>
          ),
        )}
      </div>
      <div className="divide-y divide-[#EAEFED]">
        {listedStudents.map((student) => (
          <div
            key={student.id}
            className="grid min-h-[68px] grid-cols-[250px_90px_170px_190px_110px_1fr] items-center gap-4 px-4 py-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <StudentAvatar student={student} className="h-8 w-8" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[#131C18]">
                  {student.name}
                </p>
                <p className="mt-0.5 text-[11px] text-[#8B9891]">
                  NISN {student.nisn}
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-[#131C18]">
              {student.program}
            </span>
            <span className="text-xs text-[#5A6962]">{student.period}</span>
            <span className="truncate text-xs text-[#131C18]">
              {student.mentor}
            </span>
            <StudentStatus student={student} />
            <button
              type="button"
              onClick={() => onOpenDetails(student)}
              className="justify-self-start rounded-md px-2 py-1 text-xs font-semibold text-[#14452F] transition-colors hover:bg-[#E8F5EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
            >
              Detail
            </button>
          </div>
        ))}
        {listedStudents.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-[#8B9891]">
            Tidak ada siswa yang cocok dengan pencarian atau filter.
          </p>
        )}
      </div>
    </div>
  );
}

function StudentDetailModal({ student, onClose }) {
  useEffect(() => {
    if (!student) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [student, onClose]);

  if (!student) {
    return null;
  }

  const placementDetails = [
    ["Nomor surat masuk", student.letter || "Belum tersedia"],
    ["Periode PKL", student.fullPeriod],
    ["Guru pembimbing", student.mentorFullName],
    ["Perusahaan", "PT Netviro"],
    ["Status penempatan", <StudentStatus key="status" student={student} />],
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#131C18]/45 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-detail-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[calc(100dvh-32px)] w-full max-w-[440px] overflow-y-auto rounded-xl bg-white p-5 shadow-[0_20px_60px_rgba(19,28,24,0.2)] sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h2
            id="student-detail-title"
            className="text-base font-semibold text-[#131C18]"
          >
            Detail Siswa
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail siswa"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#5A6962] transition-colors hover:bg-[#F5F7F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3 border-b border-[#EAEFED] pb-4">
          <StudentAvatar student={student} className="h-[34px] w-[34px]" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#131C18]">
              {student.name}
            </h3>
            <p className="mt-0.5 text-xs text-[#5A6962]">
              NISN {student.nisn}
              {student.className
                ? ` · ${student.className}`
                : ` · ${student.program}`}
            </p>
          </div>
        </div>

        <h3 className="mt-4 text-[13px] font-semibold text-[#131C18]">
          Penempatan
        </h3>
        <dl className="mt-1 divide-y divide-[#EAEFED]">
          {placementDetails.map(([label, value]) => (
            <div
              key={label}
              className="flex min-h-[42px] items-center justify-between gap-3 py-2"
            >
              <dt className="shrink-0 text-xs text-[#5A6962]">{label}</dt>
              <dd className="text-right text-xs font-semibold text-[#131C18]">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 flex flex-col gap-2">
          <Link
            href="/perusahaan/jurnal"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-md bg-[#14452F] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1C5C3F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F] focus-visible:ring-offset-2"
          >
            Lihat jurnal siswa
          </Link>
          <Link
            href="/perusahaan/nilai"
            onClick={onClose}
            className="inline-flex min-h-8 items-center justify-center rounded-md px-4 text-xs font-medium text-[#14452F] transition-colors hover:bg-[#E8F5EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
          >
            Input penilaian TP1–TP4
          </Link>
        </div>
      </section>
    </div>
  );
}

export default function Siswa() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");

  const visibleStudents = useMemo(
    () =>
      students.filter((student) => {
        const matchesQuery = `${student.name} ${student.nisn} ${student.program} ${student.mentor}`
          .toLocaleLowerCase("id-ID")
          .includes(normalizedQuery);
        const matchesStatus =
          statusFilter === "Semua" || student.status === statusFilter;

        return matchesQuery && matchesStatus;
      }),
    [normalizedQuery, statusFilter],
  );

  return (
    <div className="min-h-screen bg-white font-poppins text-[#131C18]">
      <SidebarPerusahaan />

      <main className="min-h-screen pb-20 md:pb-0 md:pl-[68px] lg:pl-[236px]">
        <header className="flex h-[60px] items-center justify-between border-b border-[#EAEFED] px-4 md:h-[68px] md:px-6 lg:px-8">
          <h1 className="hidden text-lg font-semibold md:block">Siswa</h1>
          <div className="flex items-center gap-3 md:hidden">
            <span className="text-base font-semibold text-[#14452F]">SIPKL</span>
            <span className="text-sm text-[#8B9891]" aria-hidden="true">
              /
            </span>
            <span className="text-sm font-semibold text-[#131C18]">Siswa</span>
          </div>
          <div className="flex items-center gap-3 md:ml-auto md:gap-4">
            <SearchField
              value={query}
              onChange={setQuery}
              className="hidden w-[190px] md:flex lg:w-[260px]"
            />
            <button
              type="button"
              aria-label="Notifikasi"
              className="relative flex h-9 w-9 items-center justify-center rounded-md text-[#5A6962] transition-colors hover:bg-[#F5F7F6]"
            >
              <Bell className="h-[17px] w-[17px]" aria-hidden="true" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#F2C94C]" />
            </button>
            <div
              aria-label="Ryan Christian"
              className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#F2C94C] text-[11px] font-semibold text-[#14452F]"
            >
              RC
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1272px] space-y-5 px-4 py-5 md:space-y-6 md:px-6 md:py-6 lg:px-8 lg:py-8">
          <section aria-labelledby="students-heading">
            <h2
              id="students-heading"
              className="text-xl font-semibold text-[#131C18] md:text-[21px] lg:text-2xl"
            >
              Siswa Bimbingan
            </h2>
            <p className="mt-1 max-w-3xl text-xs leading-5 text-[#5A6962] md:text-[13px]">
              {companyAddress}
            </p>
          </section>

          <SearchField
            value={query}
            onChange={setQuery}
            className="h-11 w-full md:hidden"
          />

          <section aria-label="Filter dan jumlah siswa">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <StatusFilter value={statusFilter} onChange={setStatusFilter} />
              <p className="text-right text-xs text-[#8B9891]">
                {visibleStudents.length} siswa
                <span className="hidden sm:inline"> terdaftar</span>
              </p>
            </div>
          </section>

          <StudentTable
            students={visibleStudents}
            onOpenDetails={setSelectedStudent}
          />

          <section
            aria-label="Daftar siswa"
            className="divide-y divide-[#EAEFED] xl:hidden"
          >
            {visibleStudents.length > 0 ? (
              visibleStudents.map((student) => (
                <StudentCard
                  key={student.id}
                  student={student}
                  onOpenDetails={setSelectedStudent}
                />
              ))
            ) : (
              <p className="py-8 text-center text-sm text-[#8B9891]">
                Tidak ada siswa yang cocok dengan pencarian atau filter.
              </p>
            )}
          </section>
        </div>
      </main>

      <StudentDetailModal
        student={selectedStudent}
        onClose={() => setSelectedStudent(null)}
      />
    </div>
  );
}

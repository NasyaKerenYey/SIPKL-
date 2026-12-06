import { useMemo, useState } from "react";
import { Link } from "@inertiajs/react";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Search,
  Users,
} from "lucide-react";
import SidebarPerusahaan from "../../component/layout/SidebarPerusahaan";
import StatusBadge from "../../component/layout/StatusBadge";

const journals = [
  {
    id: 1,
    student: "Daniella Zeina",
    initials: "DZ",
    date: "5 Des 2026",
    type: "Harian",
    excerpt:
      "Menyelesaikan endpoint autentikasi token dan pengujian unit pada modul login.",
  },
  {
    id: 2,
    student: "Nasyava Ivana",
    initials: "NI",
    date: "5 Des 2026",
    type: "Project",
    excerpt: "Membuat tampilan daftar stok barang serta filter kategori gudang.",
  },
  {
    id: 3,
    student: "Raka Aditya",
    initials: "RA",
    date: "4 Des 2026",
    type: "Harian",
    excerpt: "Melakukan migrasi skema tabel staging dan dokumentasi relasi database.",
  },
];

const studentsToFollowUp = [
  {
    name: "Fajar Pratama",
    program: "TJKT",
    note: "Terakhir mengisi jurnal 3 hari lalu (2 Des 2026)",
  },
  {
    name: "Bagas Saputra",
    program: "PPLG",
    note: "Belum mengisi jurnal minggu ini (2 hari tertunda)",
  },
];

const stats = [
  { value: "4", label: "Siswa aktif", detail: "Periode Okt – Des 2026" },
  { value: "3", label: "Jurnal menunggu", detail: "Perlu validasi Anda" },
  { value: "42", label: "Jurnal disetujui", detail: "Selama periode berjalan" },
];

function SearchField({ value, onChange, className = "" }) {
  return (
    <label className={`flex h-9 items-center gap-2.5 rounded-md bg-[#F5F7F6] px-3 ${className}`}>
      <Search className="h-[15px] w-[15px] shrink-0 text-[#8B9891]" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Cari siswa atau jurnal..."
        aria-label="Cari siswa atau jurnal"
        className="min-w-0 flex-1 bg-transparent text-xs text-[#131C18] outline-none placeholder:text-[#8B9891]"
      />
    </label>
  );
}

function JournalCard({ journal }) {
  const isProject = journal.type === "Project";

  return (
    <article className="flex flex-col gap-3 border-b border-[#EAEFED] py-4 last:border-b-0 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F5EE] text-xs font-semibold text-[#15683E]">
          {journal.initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-sm font-semibold text-[#131C18]">{journal.student}</h3>
            <span className="text-xs text-[#8B9891]" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-[#8B9891]">{journal.date}</span>
            <StatusBadge variant={isProject ? "processing" : "neutral"}>
              {journal.type}
            </StatusBadge>
          </div>
          <p className="mt-1.5 text-xs leading-5 text-[#5A6962]">{journal.excerpt}</p>
        </div>
      </div>
      <Link
        href="/perusahaan/jurnal"
        className="inline-flex h-10 items-center justify-center gap-2 self-end rounded-md bg-[#14452F] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1C5C3F] sm:h-[34px] sm:self-center"
      >
        Tinjau
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </article>
  );
}

function StudentFollowUp({ student }) {
  return (
    <article className="flex flex-col gap-2 border-b border-[#EAEFED] py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="hidden h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#F5F7F6] text-[11px] font-semibold text-[#5A6962] sm:flex">
          {student.name
            .split(" ")
            .map((part) => part[0])
            .join("")}
        </div>
        <div className="min-w-0">
          <h3 className="text-[13px] font-semibold text-[#131C18]">
            {student.name}
            <span className="font-normal text-[#5A6962]"> · {student.program}</span>
          </h3>
          <p className="mt-1 text-xs text-[#5A6962]">{student.note}</p>
        </div>
      </div>
      <StatusBadge variant="waiting">Jurnal tertunda</StatusBadge>
    </article>
  );
}

function Dashboard() {
  const [query, setQuery] = useState("");
  const today = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());
  const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");

  const visibleJournals = useMemo(
    () =>
      journals.filter((journal) =>
        `${journal.student} ${journal.type} ${journal.excerpt}`
          .toLocaleLowerCase("id-ID")
          .includes(normalizedQuery),
      ),
    [normalizedQuery],
  );
  const visibleStudents = useMemo(
    () =>
      studentsToFollowUp.filter((student) =>
        `${student.name} ${student.program} ${student.note}`
          .toLocaleLowerCase("id-ID")
          .includes(normalizedQuery),
      ),
    [normalizedQuery],
  );

  return (
    <div className="min-h-screen bg-white font-poppins text-[#131C18]">
      <SidebarPerusahaan />

      <main className="min-h-screen pb-20 md:pb-0 md:pl-[68px] lg:pl-[236px]">
        <header className="flex h-[60px] items-center justify-between border-b border-[#EAEFED] px-4 md:h-[68px] md:px-6 lg:px-8">
          <h1 className="text-lg font-semibold">Dashboard</h1>
          <div className="flex items-center gap-3 md:gap-4">
            <SearchField
              value={query}
              onChange={setQuery}
              className="hidden w-[190px] md:flex lg:w-[260px]"
            />
            <button
              type="button"
              aria-label="Notifikasi jurnal menunggu"
              className="relative flex h-9 w-9 items-center justify-center rounded-md text-[#5A6962] transition-colors hover:bg-[#F5F7F6]"
            >
              <Bell className="h-[17px] w-[17px]" aria-hidden="true" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#F2C94C]" />
            </button>
            <div
              aria-label="Ryan Christian"
              className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#14452F] text-[11px] font-semibold text-white"
            >
              RC
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1272px] space-y-7 px-4 py-5 md:space-y-7 md:px-6 md:py-6 lg:px-8 lg:py-8">
          <section aria-labelledby="welcome-heading">
            <p className="text-[11px] text-[#8B9891] md:hidden">
              {today} · PT Netviro
            </p>
            <h2
              id="welcome-heading"
              className="mt-1 text-xl font-semibold text-[#131C18] md:mt-0 md:text-[21px] lg:text-2xl"
            >
              Selamat pagi, Ryan Christian
            </h2>
            <p className="mt-1 text-[13px] text-[#5A6962] md:hidden">
              3 jurnal menunggu validasi Anda.
            </p>
            <p className="mt-1 hidden text-[13px] text-[#5A6962] md:block">
              {today} · PT Netviro · Ada 3 jurnal menunggu validasi Anda.
            </p>
          </section>

          <SearchField
            value={query}
            onChange={setQuery}
            className="h-11 w-full md:hidden"
          />

          <section aria-labelledby="journals-heading">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <h2
                  id="journals-heading"
                  className="text-[15px] font-semibold text-[#131C18] md:text-base"
                >
                  Jurnal menunggu validasi
                </h2>
                <StatusBadge variant="waiting">3 menunggu</StatusBadge>
              </div>
              <Link
                href="/perusahaan/jurnal"
                className="shrink-0 text-xs font-medium text-[#14452F] hover:underline"
              >
                Lihat semua
              </Link>
            </div>

            <div className="divide-y divide-[#EAEFED]">
              {visibleJournals.length ? (
                visibleJournals.map((journal) => (
                  <JournalCard key={journal.id} journal={journal} />
                ))
              ) : (
                <p className="py-6 text-sm text-[#8B9891]">
                  Tidak ada jurnal yang cocok dengan pencarian.
                </p>
              )}
            </div>
          </section>

          <section
            aria-label="Statistik ringkas"
            className="grid grid-cols-3 divide-x divide-[#EAEFED] border-y border-[#EAEFED] py-4 md:py-5"
          >
            {stats.map((stat) => (
              <div key={stat.label} className="px-2 first:pl-0 last:pr-0 sm:px-4 md:px-6">
                <p className="text-2xl font-semibold leading-none text-[#131C18] md:text-[26px] lg:text-[32px]">
                  {stat.value}
                </p>
                <p className="mt-2 text-[10px] leading-4 text-[#5A6962] sm:text-xs">
                  {stat.label}
                </p>
                <p className="mt-1 hidden text-[11px] text-[#8B9891] md:block">
                  {stat.detail}
                </p>
              </div>
            ))}
          </section>

          <section aria-labelledby="follow-up-heading">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2
                id="follow-up-heading"
                className="text-[15px] font-semibold text-[#131C18] md:text-base"
              >
                Siswa perlu perhatian
              </h2>
              <Link
                href="/perusahaan/siswa"
                className="shrink-0 text-xs font-medium text-[#14452F] hover:underline"
              >
                Lihat daftar siswa
              </Link>
            </div>
            <div className="divide-y divide-[#EAEFED]">
              {visibleStudents.length ? (
                visibleStudents.map((student) => (
                  <StudentFollowUp key={student.name} student={student} />
                ))
              ) : (
                normalizedQuery ? (
                  <p className="py-4 text-xs text-[#8B9891]">
                    Tidak ada siswa yang cocok dengan pencarian.
                  </p>
                ) : (
                  <div className="flex items-start gap-2 py-4 text-xs text-[#8B9891]">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#15683E]"
                      aria-hidden="true"
                    />
                    <p>
                      Semua jurnal sudah ditinjau. Siswa baru yang perlu perhatian
                      akan muncul di sini.
                    </p>
                  </div>
                )
              )}
            </div>
          </section>

          <div className="hidden items-center gap-2 text-xs text-[#8B9891] md:flex">
            <Users className="h-4 w-4" aria-hidden="true" />
            Ringkasan aktivitas siswa di PT Netviro
          </div>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;

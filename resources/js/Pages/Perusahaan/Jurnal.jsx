import { useMemo, useState } from "react";
import { Link } from "@inertiajs/react";
import {
  Bell,
  ChevronDown,
  ChevronUp,
  FileText,
  Search,
} from "lucide-react";
import SidebarPerusahaan from "../../component/layout/SidebarPerusahaan";
import StatusBadge from "../../component/layout/StatusBadge";

const journalEntries = [
  {
    id: 1,
    student: "Daniella Zeina",
    program: "PPLG",
    date: "Sabtu, 5 Des 2026",
    shortDate: "5 Des 2026",
    type: "Harian",
    title: "Implementasi Autentikasi JWT & Pengujian Endpoint",
    description:
      "Hari ini melanjutkan pengerjaan modul autentikasi untuk aplikasi internal PT Netviro. Fokus utama pada validasi token dan penanganan error respons API agar konsisten di seluruh layanan.",
    bullets: [
      "Menambahkan middleware verifikasi refresh token dan rotasi sesi otomatis.",
      "Menulis 12 skenario pengujian unit pada endpoint login, logout, dan reset kata sandi.",
      "Mendokumentasikan struktur payload respons di halaman Swagger internal.",
    ],
    attachment: "screenshot-hasil-unit-test.png (12/12 lulus)",
    submittedAt: "Dikirim 5 Des 2026, 08.15 WIB",
    status: "Menunggu",
  },
  {
    id: 2,
    student: "Nasyava Ivana",
    program: "PPLG",
    date: "Sabtu, 5 Des 2026",
    shortDate: "5 Des 2026",
    type: "Project",
    title: "Pembuatan daftar stok dan filter kategori gudang",
    description:
      "Membuat tampilan daftar stok barang serta filter kategori gudang.",
    bullets: [],
    attachment: null,
    submittedAt: "Dikirim 5 Des 2026",
    status: "Menunggu",
  },
  {
    id: 3,
    student: "Raka Aditya",
    program: "PPLG",
    date: "Jumat, 4 Des 2026",
    shortDate: "4 Des 2026",
    type: "Harian",
    title: "Migrasi skema database staging dan dokumentasi relasi",
    description:
      "Melakukan migrasi skema database staging dan dokumentasi relasi.",
    bullets: [],
    attachment: null,
    submittedAt: "Dikirim 4 Des 2026",
    status: "Menunggu",
  },
  {
    id: 4,
    student: "Daniella Zeina",
    program: "PPLG",
    date: "Kamis, 3 Des 2026",
    shortDate: "3 Des 2026",
    type: "Harian",
    title: "Setup environment Docker dan konfigurasi Redis cache",
    description:
      "Menyiapkan environment Docker untuk layanan internal dan konfigurasi Redis cache.",
    bullets: [],
    attachment: null,
    submittedAt: "Dikirim 3 Des 2026",
    status: "Disetujui",
  },
];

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
        placeholder="Cari uraian atau siswa..."
        aria-label="Cari uraian atau siswa"
        className="min-w-0 flex-1 bg-transparent text-xs text-[#131C18] outline-none placeholder:text-[#8B9891]"
      />
    </label>
  );
}

function FilterSelect({ label, value, onChange, options, className = "" }) {
  return (
    <label className={`relative flex h-10 min-w-0 ${className}`}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-full w-full appearance-none rounded-md border border-[#DCE3DF] bg-white px-3 pr-9 text-xs text-[#131C18] outline-none transition-colors focus:border-[#14452F] focus:ring-2 focus:ring-[#14452F]/10"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9891]"
        aria-hidden="true"
      />
    </label>
  );
}

function JournalStatus({ status }) {
  return (
    <StatusBadge variant={status === "Disetujui" ? "active" : "waiting"}>
      {status}
    </StatusBadge>
  );
}

function JournalEntry({
  entry,
  expanded,
  selected,
  status,
  onToggleExpanded,
  onToggleSelected,
  onApprove,
}) {
  const isApproved = status === "Disetujui";

  return (
    <article className="border-b border-[#EAEFED] py-4 last:border-b-0">
      <div className="flex min-w-0 items-start gap-3">
        <input
          type="checkbox"
          checked={selected}
          disabled={isApproved}
          onChange={() => onToggleSelected(entry.id)}
          aria-label={`Pilih jurnal ${entry.student} tanggal ${entry.shortDate}`}
          className="mt-1 h-4 w-4 shrink-0 rounded border-[#C7D2CC] accent-[#14452F] disabled:cursor-not-allowed disabled:opacity-50"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <button
              type="button"
              onClick={onToggleExpanded}
              aria-expanded={expanded}
              className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
            >
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[13px] font-semibold text-[#131C18]">
                  {entry.student}
                  <span className="font-normal text-[#5A6962]">
                    {" "}
                    · {entry.program}
                  </span>
                </span>
                <span className="text-[11px] text-[#8B9891]">{entry.date}</span>
              </span>
              <span className="mt-1 block truncate text-[13px] font-semibold text-[#131C18] sm:hidden">
                {entry.title}
              </span>
            </button>
            <div className="flex shrink-0 items-center gap-2 pl-0 sm:pl-2">
              <StatusBadge
                variant={entry.type === "Project" ? "processing" : "neutral"}
              >
                {entry.type}
              </StatusBadge>
              <JournalStatus status={status} />
              <button
                type="button"
                onClick={onToggleExpanded}
                aria-label={`${expanded ? "Tutup" : "Buka"} jurnal ${entry.student}`}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[#5A6962] transition-colors hover:bg-[#F5F7F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
              >
                {expanded ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {expanded && (
            <div className="mt-3">
              <h3 className="hidden text-sm font-semibold text-[#131C18] sm:block">
                {entry.title}
              </h3>
              <p className="mt-1 text-xs leading-[1.6] text-[#5A6962]">
                {entry.description}
              </p>
              {entry.bullets.length > 0 && (
                <ul className="mt-2 space-y-1.5 pl-2 text-xs leading-5 text-[#5A6962]">
                  {entry.bullets.map((bullet) => (
                    <li key={bullet}>{`• ${bullet}`}</li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex min-w-0 flex-col gap-2">
                  {entry.attachment && (
                    <div className="inline-flex w-fit max-w-full items-center gap-2 rounded-md bg-[#F5F7F6] px-3 py-2 text-[11px] text-[#8B9891]">
                      <FileText
                        className="h-4 w-4 shrink-0 text-[#8B9891]"
                        aria-hidden="true"
                      />
                      <span className="truncate">{entry.attachment}</span>
                    </div>
                  )}
                  <p className="text-[11px] text-[#8B9891]">
                    {entry.submittedAt}
                  </p>
                </div>
                {!isApproved && (
                  <button
                    type="button"
                    onClick={() => onApprove(entry.id)}
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-md bg-[#14452F] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1C5C3F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F] focus-visible:ring-offset-2"
                  >
                    Setujui jurnal
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Jurnal() {
  const [query, setQuery] = useState("");
  const [studentFilter, setStudentFilter] = useState("Semua siswa");
  const [typeFilter, setTypeFilter] = useState("Semua jenis");
  const [statusFilter, setStatusFilter] = useState("Semua status");
  const [expandedId, setExpandedId] = useState(1);
  const [selectedIds, setSelectedIds] = useState([1, 2]);
  const [approvedIds, setApprovedIds] = useState([]);
  const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");

  const visibleEntries = useMemo(
    () =>
      journalEntries.filter((entry) => {
        const status = approvedIds.includes(entry.id)
          ? "Disetujui"
          : entry.status;
        const searchableContent = [
          entry.student,
          entry.program,
          entry.type,
          entry.title,
          entry.description,
          ...entry.bullets,
        ]
          .join(" ")
          .toLocaleLowerCase("id-ID");

        return (
          searchableContent.includes(normalizedQuery) &&
          (studentFilter === "Semua siswa" || entry.student === studentFilter) &&
          (typeFilter === "Semua jenis" || entry.type === typeFilter) &&
          (statusFilter === "Semua status" || status === statusFilter)
        );
      }),
    [
      approvedIds,
      normalizedQuery,
      statusFilter,
      studentFilter,
      typeFilter,
    ],
  );

  const pendingCount = journalEntries.filter(
    (entry) => !approvedIds.includes(entry.id) && entry.status === "Menunggu",
  ).length;
  const pendingSelectedIds = selectedIds.filter(
    (id) => !approvedIds.includes(id),
  );
  const studentOptions = [
    { value: "Semua siswa", label: "Semua siswa" },
    ...Array.from(new Set(journalEntries.map((entry) => entry.student))).map(
      (student) => ({ value: student, label: student }),
    ),
  ];

  function toggleSelected(id) {
    setSelectedIds((currentIds) =>
      currentIds.includes(id)
        ? currentIds.filter((currentId) => currentId !== id)
        : [...currentIds, id],
    );
  }

  function approveEntries(ids) {
    const idsToApprove = ids.filter((id) => !approvedIds.includes(id));

    if (idsToApprove.length === 0) {
      return;
    }

    setApprovedIds((currentIds) => [...new Set([...currentIds, ...idsToApprove])]);
    setSelectedIds((currentIds) =>
      currentIds.filter((currentId) => !idsToApprove.includes(currentId)),
    );
  }

  return (
    <div className="min-h-screen bg-white font-poppins text-[#131C18]">
      <SidebarPerusahaan />

      <main className="min-h-screen pb-24 md:pb-0 md:pl-[68px] lg:pl-[236px]">
        <header className="flex h-[60px] items-center justify-between border-b border-[#EAEFED] px-4 md:h-[68px] md:px-6 lg:px-8">
          <h1 className="hidden text-lg font-semibold md:block">Jurnal</h1>
          <div className="flex items-center gap-3 md:hidden">
            <span className="text-base font-semibold text-[#14452F]">SIPKL</span>
            <span className="text-sm text-[#8B9891]" aria-hidden="true">
              /
            </span>
            <span className="text-sm font-semibold text-[#131C18]">Jurnal</span>
          </div>
          <div className="flex items-center gap-3 md:ml-auto md:gap-4">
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
              className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#F2C94C] text-[11px] font-semibold text-[#14452F]"
            >
              RC
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1272px] space-y-5 px-4 py-5 md:space-y-6 md:px-6 md:py-6 lg:px-8 lg:py-8">
          <section aria-labelledby="journals-heading">
            <h2
              id="journals-heading"
              className="text-xl font-semibold text-[#131C18] md:text-[21px] lg:text-2xl"
            >
              Jurnal Siswa
            </h2>
            <p className="mt-1 text-xs text-[#5A6962] md:text-[13px]">
              Jurnal tidak bisa ditolak dan otomatis terkunci setelah disetujui.
            </p>
          </section>

          <SearchField
            value={query}
            onChange={setQuery}
            className="h-11 w-full md:hidden"
          />

          <section aria-label="Filter jurnal">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:flex">
              <FilterSelect
                label="Filter siswa"
                value={studentFilter}
                onChange={setStudentFilter}
                options={studentOptions}
                className="col-span-2 md:flex-1"
              />
              <FilterSelect
                label="Filter jenis jurnal"
                value={typeFilter}
                onChange={setTypeFilter}
                options={[
                  { value: "Semua jenis", label: "Semua jenis" },
                  { value: "Harian", label: "Harian" },
                  { value: "Project", label: "Project" },
                ]}
                className="md:w-[150px]"
              />
              <FilterSelect
                label="Filter status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "Semua status", label: "Semua status" },
                  { value: "Menunggu", label: `Menunggu (${pendingCount})` },
                  { value: "Disetujui", label: "Disetujui" },
                ]}
                className="md:w-[170px]"
              />
            </div>
            <p className="mt-3 text-right text-xs text-[#8B9891]">
              {pendingCount} jurnal menunggu · {visibleEntries.length} ditampilkan
            </p>
          </section>

          <section aria-label="Daftar jurnal siswa">
            <div className="divide-y divide-[#EAEFED]">
              {visibleEntries.map((entry) => {
                const status = approvedIds.includes(entry.id)
                  ? "Disetujui"
                  : entry.status;

                return (
                  <JournalEntry
                    key={entry.id}
                    entry={entry}
                    expanded={expandedId === entry.id}
                    selected={selectedIds.includes(entry.id) && status !== "Disetujui"}
                    status={status}
                    onToggleExpanded={() =>
                      setExpandedId((currentId) =>
                        currentId === entry.id ? null : entry.id,
                      )
                    }
                    onToggleSelected={toggleSelected}
                    onApprove={(id) => approveEntries([id])}
                  />
                );
              })}
              {visibleEntries.length === 0 && (
                <p className="py-8 text-center text-sm text-[#8B9891]">
                  Tidak ada jurnal yang cocok dengan pencarian atau filter.
                </p>
              )}
            </div>
          </section>
        </div>
      </main>

      {pendingSelectedIds.length > 0 && (
        <div className="fixed inset-x-4 bottom-[76px] z-20 mx-auto flex max-w-[360px] items-center justify-between gap-3 rounded-lg bg-[#14452F] px-4 py-3 text-white shadow-lg md:bottom-5 md:max-w-[340px]">
          <p className="text-xs font-semibold">
            {pendingSelectedIds.length} dipilih
          </p>
          <button
            type="button"
            onClick={() => approveEntries(pendingSelectedIds)}
            className="inline-flex min-h-9 items-center justify-center rounded-md bg-[#F2C94C] px-3 text-xs font-semibold text-[#14452F] transition-colors hover:bg-[#E8BB32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Setujui {pendingSelectedIds.length} terpilih
          </button>
        </div>
      )}
    </div>
  );
}

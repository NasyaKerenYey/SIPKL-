import { useMemo, useState } from "react";
import { Link } from "@inertiajs/react";
import {
  Bell,
  Check,
  ChevronDown,
  ClipboardList,
  Plus,
  Search,
  Send,
  X,
} from "lucide-react";
import SidebarPerusahaan from "../../component/layout/SidebarPerusahaan";
import StatusBadge from "../../component/layout/StatusBadge";

const initialTickets = [
  {
    id: "LPR-2026-014",
    student: "Bagas Saputra",
    studentClass: "XII TJKT 1",
    type: "Kedisiplinan",
    date: "5 Des 2026",
    status: "Menunggu guru",
    description:
      "Siswa beberapa kali datang terlambat dan belum menyampaikan alasan kepada pembimbing.",
    replies: [],
  },
  {
    id: "LPR-2026-011",
    student: "Fajar Pratama",
    studentClass: "XII TJKT 1",
    type: "Jurnal tertunda",
    date: "2 Des 2026",
    status: "Diproses guru",
    description:
      "Fajar belum mengisi jurnal harian selama 3 hari berturut-turut meskipun hadir di kantor.",
    replies: [
      {
        sender: "Ryan Christian (Mentor)",
        time: "2 Des, 10.15",
        message:
          "Fajar belum mengisi jurnal harian selama 3 hari berturut-turut meskipun hadir di kantor.",
      },
      {
        sender: "Siti Rahmawati (Guru Pembimbing)",
        time: "2 Des, 14.30",
        message:
          "Terima kasih infonya, Pak. Saya sudah menghubungi siswa dan meminta kelengkapan jurnal hari ini.",
      },
    ],
  },
  {
    id: "LPR-2026-007",
    student: "Nasyava Ivana",
    studentClass: "XII PPLG 1",
    type: "Penyesuaian jadwal",
    date: "21 Nov 2026",
    status: "Selesai",
    description:
      "Memohon penyesuaian jadwal praktik karena ada perubahan kebutuhan tim proyek.",
    replies: [],
  },
];

const students = [
  "Bagas Saputra · XII TJKT 1",
  "Fajar Pratama · XII TJKT 1",
  "Nasyava Ivana · XII PPLG 1",
  "Daniella Zeina · XII PPLG 1",
  "Raka Aditya · XII PPLG 1",
];
const reportTypes = [
  "Kedisiplinan",
  "Jurnal tertunda",
  "Penyesuaian jadwal",
  "Kendala di tempat PKL",
];

function SearchField({ value, onChange, className = "" }) {
  return (
    <label
      className={`flex h-9 min-w-0 items-center gap-2.5 rounded-md bg-[#F5F7F6] px-3 ${className}`}
    >
      <Search
        className="h-[15px] w-[15px] shrink-0 text-[#8B9891]"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Cari nomor tiket atau siswa..."
        aria-label="Cari nomor tiket atau siswa"
        className="min-w-0 flex-1 bg-transparent text-xs text-[#131C18] outline-none placeholder:text-[#8B9891]"
      />
    </label>
  );
}

function StatusPill({ status }) {
  const variant =
    status === "Selesai"
      ? "active"
      : status === "Diproses guru"
        ? "processing"
        : "waiting";

  return <StatusBadge variant={variant}>{status}</StatusBadge>;
}

function TicketDetailsButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 items-center justify-center rounded-md px-3 text-xs font-medium text-[#14452F] transition-colors hover:bg-[#E8F5EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
    >
      Detail
    </button>
  );
}

function CreateTicketDialog({
  student,
  setStudent,
  reportType,
  setReportType,
  description,
  setDescription,
  onClose,
  onSubmit,
}) {
  const isDescriptionValid = description.trim().length >= 10;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#131C18]/40 px-0 sm:items-center sm:px-4 sm:py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-ticket-title"
        className="w-full max-w-[440px] rounded-t-xl bg-white px-6 pb-[calc(24px+env(safe-area-inset-bottom))] pt-6 shadow-xl sm:rounded-xl sm:pb-7"
      >
        <div className="flex items-center justify-between">
          <h2 id="create-ticket-title" className="text-base font-semibold">
            Buat tiket laporan
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form tiket"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#5A6962] hover:bg-[#F5F7F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
          >
            <X className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>

        <form className="mt-5 flex flex-col gap-4" onSubmit={onSubmit}>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#131C18]">
            Siswa
            <span className="relative">
              <select
                value={student}
                onChange={(event) => setStudent(event.target.value)}
                className="h-10 w-full appearance-none rounded-md border border-[#DCE3DF] bg-white px-3 pr-9 text-xs font-normal text-[#131C18] outline-none transition-colors focus:border-[#14452F] focus:ring-2 focus:ring-[#14452F]/10"
              >
                {students.map((studentOption) => (
                  <option key={studentOption} value={studentOption}>
                    {studentOption}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9891]"
                aria-hidden="true"
              />
            </span>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#131C18]">
            Jenis laporan
            <span className="relative">
              <select
                value={reportType}
                onChange={(event) => setReportType(event.target.value)}
                className="h-10 w-full appearance-none rounded-md border border-[#DCE3DF] bg-white px-3 pr-9 text-xs font-normal text-[#131C18] outline-none transition-colors focus:border-[#14452F] focus:ring-2 focus:ring-[#14452F]/10"
              >
                {reportTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9891]"
                aria-hidden="true"
              />
            </span>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#131C18]">
            Uraian kejadian
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              aria-invalid={!isDescriptionValid}
              className="min-h-[100px] resize-y rounded-md border border-[#DCE3DF] bg-white px-3 py-2.5 text-[13px] font-normal leading-5 text-[#131C18] outline-none transition-colors placeholder:text-[#8B9891] focus:border-[#14452F] focus:ring-2 focus:ring-[#14452F]/10"
              placeholder="Jelaskan kejadian yang perlu ditindaklanjuti..."
            />
            <span className="flex items-center justify-between text-[11px]">
              <span
                className={
                  isDescriptionValid ? "text-[#8B9891]" : "text-[#B42318]"
                }
              >
                {isDescriptionValid
                  ? "Laporan akan diteruskan ke guru pembimbing."
                  : "Minimal 10 karakter"}
              </span>
              <span
                className={
                  isDescriptionValid ? "text-[#8B9891]" : "text-[#B42318]"
                }
              >
                {description.trim().length} / 10
              </span>
            </span>
          </label>

          <p className="text-[11px] leading-4 text-[#8B9891]">
            Laporan dikirim ke guru pembimbing terkait untuk ditindaklanjuti.
          </p>
          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-md px-4 text-xs font-medium text-[#5A6962] transition-colors hover:bg-[#F5F7F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!isDescriptionValid}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#14452F] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1C5C3F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#9BB8AA]"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Kirim tiket
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function TicketDetailsDialog({ ticket, onClose, onReply }) {
  const [reply, setReply] = useState("");

  function submitReply(event) {
    event.preventDefault();
    const message = reply.trim();

    if (!message) {
      return;
    }

    onReply(ticket.id, message);
    setReply("");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#131C18]/40 px-0 sm:items-center sm:px-4 sm:py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-detail-title"
        className="flex max-h-[92vh] w-full max-w-[440px] flex-col rounded-t-xl bg-white px-6 pb-[calc(24px+env(safe-area-inset-bottom))] pt-6 shadow-xl sm:rounded-xl sm:pb-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <h2
              id="ticket-detail-title"
              className="truncate text-[15px] font-semibold"
            >
              {ticket.id}
            </h2>
            <StatusPill status={ticket.status} />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail tiket"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#5A6962] hover:bg-[#F5F7F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
          >
            <X className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 border-b border-[#EAEFED] pb-3">
          <p className="text-sm font-medium text-[#131C18]">
            {ticket.student} · {ticket.studentClass}
          </p>
          <p className="mt-1 text-xs text-[#8B9891]">
            Jenis: {ticket.type} · Dibuat {ticket.date}
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto py-4">
          <h3 className="text-[13px] font-semibold text-[#131C18]">
            Riwayat balasan
          </h3>
          <div className="mt-3 flex flex-col gap-3">
            {(ticket.replies.length
              ? ticket.replies
              : [
                  {
                    sender: "Ryan Christian (Mentor)",
                    time: ticket.date,
                    message: ticket.description,
                  },
                ]
            ).map((replyItem, index) => (
              <article
                key={`${replyItem.sender}-${replyItem.time}-${index}`}
                className="border-b border-[#EAEFED] pb-3 last:border-b-0 last:pb-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <h4 className="text-xs font-medium text-[#131C18]">
                    {replyItem.sender}
                  </h4>
                  <time className="text-[11px] text-[#8B9891]">
                    {replyItem.time}
                  </time>
                </div>
                <p className="mt-1 text-xs leading-5 text-[#5A6962]">
                  {replyItem.message}
                </p>
              </article>
            ))}
          </div>
        </div>

        <form
          onSubmit={submitReply}
          className="flex items-center gap-2 rounded-md border border-[#DCE3DF] bg-[#F5F7F6] px-3"
        >
          <input
            value={reply}
            onChange={(event) => setReply(event.target.value)}
            aria-label="Tulis balasan"
            placeholder="Tulis balasan..."
            className="h-11 min-w-0 flex-1 bg-transparent text-xs text-[#131C18] outline-none placeholder:text-[#8B9891]"
          />
          <button
            type="submit"
            disabled={!reply.trim()}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold text-[#14452F] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F] disabled:cursor-not-allowed disabled:text-[#8B9891]"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Kirim
          </button>
        </form>
      </section>
    </div>
  );
}

export default function Lapor() {
  const [tickets, setTickets] = useState(initialTickets);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua status");
  const [activeDialog, setActiveDialog] = useState(null);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [newStudent, setNewStudent] = useState(students[0]);
  const [newReportType, setNewReportType] = useState(reportTypes[0]);
  const [newDescription, setNewDescription] = useState("Sering");
  const [notice, setNotice] = useState("");

  const selectedTicket = tickets.find((ticket) => ticket.id === selectedTicketId);
  const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");
  const visibleTickets = useMemo(
    () =>
      tickets.filter((ticket) => {
        const matchesQuery =
          `${ticket.id} ${ticket.student} ${ticket.type}`
            .toLocaleLowerCase("id-ID")
            .includes(normalizedQuery);
        const matchesStatus =
          statusFilter === "Semua status" || ticket.status === statusFilter;

        return matchesQuery && matchesStatus;
      }),
    [normalizedQuery, statusFilter, tickets],
  );

  function openCreateDialog() {
    setNewDescription("Sering");
    setNotice("");
    setActiveDialog("create");
  }

  function closeDialog() {
    setActiveDialog(null);
    setSelectedTicketId(null);
  }

  function openTicket(ticketId) {
    setSelectedTicketId(ticketId);
    setActiveDialog("detail");
  }

  function createTicket(event) {
    event.preventDefault();
    const description = newDescription.trim();

    if (description.length < 10) {
      return;
    }

    const studentParts = newStudent.split(" · ");
    const nextTicketNumber =
      Math.max(
        ...tickets.map((ticket) => Number(ticket.id.split("-").at(-1))),
      ) + 1;
    const ticket = {
      id: `LPR-2026-${String(nextTicketNumber).padStart(3, "0")}`,
      student: studentParts[0],
      studentClass: studentParts[1],
      type: newReportType,
      date: "6 Des 2026",
      status: "Menunggu guru",
      description,
      replies: [],
    };

    setTickets((currentTickets) => [ticket, ...currentTickets]);
    setStatusFilter("Semua status");
    setQuery("");
    setActiveDialog(null);
    setNotice(`Tiket ${ticket.id} berhasil dibuat.`);
  }

  function addReply(ticketId, message) {
    const time = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());

    setTickets((currentTickets) =>
      currentTickets.map((ticket) =>
        ticket.id === ticketId
          ? {
              ...ticket,
              replies: [
                ...ticket.replies,
                {
                  sender: "Ryan Christian (Mentor)",
                  time,
                  message,
                },
              ],
            }
          : ticket,
      ),
    );
  }

  return (
    <div className="min-h-screen bg-white font-poppins text-[#131C18]">
      <SidebarPerusahaan />

      <main className="min-h-screen pb-20 md:pb-0 md:pl-[68px] lg:pl-[236px]">
        <header className="flex h-[60px] items-center justify-between border-b border-[#EAEFED] px-4 md:h-[68px] md:px-6 lg:px-8">
          <h1 className="hidden text-lg font-semibold md:block">Lapor</h1>
          <div className="flex items-center gap-3 md:hidden">
            <span className="text-base font-semibold text-[#14452F]">SIPKL</span>
            <span className="text-sm text-[#8B9891]" aria-hidden="true">
              /
            </span>
            <span className="text-sm font-semibold text-[#131C18]">Lapor</span>
          </div>
          <div className="flex items-center gap-3 md:gap-4">
            <SearchField
              value={query}
              onChange={setQuery}
              className="hidden w-[190px] md:flex lg:w-[280px]"
            />
            <button
              type="button"
              aria-label="Notifikasi laporan"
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

        <div className="mx-auto max-w-[1272px] space-y-5 px-4 py-5 md:space-y-5 md:px-6 md:py-6 lg:px-8 lg:py-7">
          <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-[#131C18] md:text-[21px] lg:text-2xl">
                Laporan ke Guru
              </h2>
              <p className="mt-1 max-w-[740px] text-xs leading-5 text-[#5A6962] md:text-[13px]">
                <span className="md:hidden">
                  Laporan diteruskan ke guru pembimbing, lalu admin sekolah
                  memutuskan.
                </span>
                <span className="hidden md:inline">
                  Mentor tidak bisa menghentikan siswa sendiri. Laporan
                  diteruskan ke guru pembimbing, lalu admin sekolah memutuskan.
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateDialog}
              className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-md bg-[#14452F] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1C5C3F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F] focus-visible:ring-offset-2 sm:w-auto"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Buat Tiket
            </button>
          </section>

          {notice && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-md border border-[#D4E9DC] bg-[#E8F5EE] px-3 py-2.5 text-xs text-[#15683E]"
            >
              <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{notice}</p>
              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Tutup notifikasi"
                className="ml-auto flex h-5 w-5 shrink-0 items-center justify-center rounded text-[#15683E] hover:bg-white/70"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <section aria-label="Daftar tiket laporan">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-[#8B9891]">
                <ClipboardList
                  className="h-4 w-4 text-[#14452F]"
                  aria-hidden="true"
                />
                {visibleTickets.length} tiket laporan
              </div>
              <label className="relative flex h-10 w-full sm:w-[180px]">
                <span className="sr-only">Filter status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="h-full w-full appearance-none rounded-md border border-[#DCE3DF] bg-white px-3 pr-9 text-xs text-[#131C18] outline-none transition-colors focus:border-[#14452F] focus:ring-2 focus:ring-[#14452F]/10"
                >
                  {[
                    "Semua status",
                    "Menunggu guru",
                    "Diproses guru",
                    "Selesai",
                  ].map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9891]"
                  aria-hidden="true"
                />
              </label>
            </div>

            <div className="hidden overflow-hidden rounded-md border border-[#EAEFED] lg:block">
              <div className="grid grid-cols-[150px_minmax(150px,1.1fr)_minmax(150px,1.1fr)_140px_150px_80px] gap-3 bg-[#F5F7F6] px-4 py-3 text-[10px] font-semibold tracking-[0.08em] text-[#8B9891]">
                <span>NOMOR TIKET</span>
                <span>SISWA</span>
                <span>JENIS LAPORAN</span>
                <span>TANGGAL</span>
                <span>STATUS</span>
                <span className="sr-only">AKSI</span>
              </div>
              <div className="divide-y divide-[#EAEFED]">
                {visibleTickets.length ? (
                  visibleTickets.map((ticket) => (
                    <article
                      key={ticket.id}
                      className="grid grid-cols-[150px_minmax(150px,1.1fr)_minmax(150px,1.1fr)_140px_150px_80px] items-center gap-3 px-4 py-3.5"
                    >
                      <button
                        type="button"
                        onClick={() => openTicket(ticket.id)}
                        className="w-fit text-left text-[13px] font-medium text-[#14452F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
                      >
                        {ticket.id}
                      </button>
                      <span className="truncate text-[13px] font-medium text-[#131C18]">
                        {ticket.student}
                      </span>
                      <span className="truncate text-[13px] text-[#5A6962]">
                        {ticket.type}
                      </span>
                      <span className="text-xs text-[#8B9891]">
                        {ticket.date}
                      </span>
                      <StatusPill status={ticket.status} />
                      <TicketDetailsButton
                        onClick={() => openTicket(ticket.id)}
                      />
                    </article>
                  ))
                ) : (
                  <p className="px-4 py-8 text-center text-sm text-[#8B9891]">
                    Tidak ada tiket yang cocok dengan filter.
                  </p>
                )}
              </div>
            </div>

            <div className="hidden divide-y divide-[#EAEFED] md:block lg:hidden">
              {visibleTickets.length ? (
                visibleTickets.map((ticket) => (
                  <article
                    key={ticket.id}
                    className="flex items-start justify-between gap-4 py-4"
                  >
                    <button
                      type="button"
                      onClick={() => openTicket(ticket.id)}
                      className="min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
                    >
                      <span className="block truncate text-[13px] font-semibold text-[#131C18]">
                        {ticket.id} · {ticket.student}
                      </span>
                      <span className="mt-1 block text-xs text-[#5A6962]">
                        {ticket.type} · {ticket.date}
                      </span>
                    </button>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <StatusPill status={ticket.status} />
                      <TicketDetailsButton
                        onClick={() => openTicket(ticket.id)}
                      />
                    </div>
                  </article>
                ))
              ) : (
                <p className="py-8 text-center text-sm text-[#8B9891]">
                  Tidak ada tiket yang cocok dengan filter.
                </p>
              )}
            </div>

            <div className="divide-y divide-[#EAEFED] md:hidden">
              {visibleTickets.length ? (
                visibleTickets.map((ticket) => (
                  <article key={ticket.id} className="py-4">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openTicket(ticket.id)}
                        className="text-left text-xs font-medium text-[#14452F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
                      >
                        {ticket.id}
                      </button>
                      <StatusPill status={ticket.status} />
                    </div>
                    <button
                      type="button"
                      onClick={() => openTicket(ticket.id)}
                      className="mt-2 block text-left text-sm font-semibold text-[#131C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
                    >
                      {ticket.student}
                    </button>
                    <p className="mt-1 text-xs text-[#5A6962]">
                      {ticket.type} · {ticket.date}
                    </p>
                    <div className="mt-2 flex justify-end">
                      <TicketDetailsButton
                        onClick={() => openTicket(ticket.id)}
                      />
                    </div>
                  </article>
                ))
              ) : (
                <p className="py-8 text-center text-sm text-[#8B9891]">
                  Tidak ada tiket yang cocok dengan filter.
                </p>
              )}
            </div>
          </section>

          <div className="hidden items-center gap-2 text-xs text-[#8B9891] md:flex">
            <Link
              href="/perusahaan/dashboard"
              className="font-medium text-[#14452F] hover:underline"
            >
              Kembali ke Dashboard
            </Link>
            <span aria-hidden="true">·</span>
            Laporan ditindaklanjuti oleh guru pembimbing dan admin sekolah
          </div>
        </div>
      </main>

      {activeDialog === "create" && (
        <CreateTicketDialog
          student={newStudent}
          setStudent={setNewStudent}
          reportType={newReportType}
          setReportType={setNewReportType}
          description={newDescription}
          setDescription={setNewDescription}
          onClose={closeDialog}
          onSubmit={createTicket}
        />
      )}
      {activeDialog === "detail" && selectedTicket && (
        <TicketDetailsDialog
          ticket={selectedTicket}
          onClose={closeDialog}
          onReply={addReply}
        />
      )}
    </div>
  );
}

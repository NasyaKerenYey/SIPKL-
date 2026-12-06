import { useMemo, useState } from "react";
import { Link } from "@inertiajs/react";
import {
  Bell,
  Check,
  ChevronDown,
  RotateCcw,
  Save,
  Search,
} from "lucide-react";
import SidebarPerusahaan from "../../component/layout/SidebarPerusahaan";

const objectives = [
  {
    id: "TP1",
    description:
      "Menerapkan soft skills yang dibutuhkan dalam dunia kerja (tempat PKL)",
    companyScore: "90",
    teacherScore: "88",
    achievement:
      "Menunjukkan kedisiplinan, tanggung jawab, dan kolaborasi tim dengan sangat baik.",
  },
  {
    id: "TP2",
    description:
      "Menerapkan norma, POS, dan K3LH yang ada pada dunia kerja (tempat PKL)",
    companyScore: "88",
    teacherScore: "86",
    achievement:
      "Mematuhi prosedur operasional standar perusahaan serta menerapkan prinsip K3LH.",
  },
  {
    id: "TP3",
    description:
      "Menerapkan kompetensi teknis yang dipelajari di sekolah dan dunia kerja",
    companyScore: "105",
    teacherScore: "85",
    achievement:
      "Mampu menyelesaikan tugas pengembangan API dan pengujian unit secara mandiri.",
  },
  {
    id: "TP4",
    description:
      "Memahami alur bisnis dunia kerja tempat PKL dan wawasan wirausaha",
    companyScore: "86",
    teacherScore: null,
    achievement:
      "Memahami alur kerja proyek dan berkomunikasi aktif saat rapat harian tim.",
  },
];

const students = [
  { name: "Daniella Zeina", className: "XII PPLG 1", nisn: "0091287234" },
  { name: "Nasyava Ivana", className: "XII PPLG 1", nisn: "0091287235" },
  { name: "Raka Aditya", className: "XII PPLG 1", nisn: "0091287236" },
  { name: "Fajar Pratama", className: "XII TJKT 1", nisn: "0091287237" },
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
        placeholder="Cari siswa..."
        aria-label="Cari siswa"
        className="min-w-0 flex-1 bg-transparent text-xs text-[#131C18] outline-none placeholder:text-[#8B9891]"
      />
    </label>
  );
}

function ScoreInput({ value, onChange, disabled, label, error }) {
  return (
    <div>
      <label className="sr-only" htmlFor={label}>
        Skor IDUKA untuk {label}
      </label>
      <input
        id={label}
        type="number"
        inputMode="numeric"
        min="0"
        max="100"
        step="1"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        className={`h-9 w-[66px] rounded-md border bg-white px-2 text-center text-[13px] font-medium outline-none transition-colors focus:border-[#14452F] focus:ring-2 focus:ring-[#14452F]/10 disabled:bg-[#F5F7F6] disabled:text-[#8B9891] ${
          error ? "border-[#B42318] text-[#B42318]" : "border-[#DCE3DF] text-[#131C18]"
        }`}
      />
      {error && (
        <p className="mt-1 text-[10px] leading-4 text-[#B42318]">
          Skor harus 0–100
        </p>
      )}
    </div>
  );
}

function ScoreRow({
  objective,
  score,
  average,
  error,
  disabled,
  onScoreChange,
}) {
  return (
    <article className="border-b border-[#EAEFED] py-4 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-3 lg:grid lg:grid-cols-[minmax(240px,1.35fr)_118px_82px_92px_minmax(250px,1.75fr)] lg:items-start lg:gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#14452F]">
            {objective.id}
          </p>
          <h3 className="mt-1 text-[13px] font-medium leading-5 text-[#131C18]">
            {objective.description}
          </h3>
        </div>

        <div className="grid grid-cols-3 gap-3 lg:contents">
          <div className="flex flex-col gap-1 lg:items-start">
            <span className="text-[10px] font-medium uppercase tracking-wide text-[#8B9891] lg:hidden">
              IDUKA
            </span>
            <ScoreInput
              label={`${objective.id}-desktop`}
              value={score}
              onChange={onScoreChange}
              disabled={disabled}
              error={error}
            />
          </div>
          <div className="flex flex-col gap-1 lg:items-start">
            <span className="text-[10px] font-medium uppercase tracking-wide text-[#8B9891] lg:hidden">
              Guru
            </span>
            <span className="pt-2 text-[13px] text-[#5A6962]">
              {objective.teacherScore ?? "Belum"}
            </span>
          </div>
          <div className="flex flex-col gap-1 lg:items-start">
            <span className="text-[10px] font-medium uppercase tracking-wide text-[#8B9891] lg:hidden">
              Rata-rata
            </span>
            <span className="pt-2 text-[13px] font-semibold text-[#131C18]">
              {average === null ? "—" : average}
            </span>
          </div>
        </div>

        <div className="min-w-0 lg:pt-1">
          <p className="text-xs leading-5 text-[#5A6962]">
            {objective.achievement}
          </p>
        </div>
      </div>
    </article>
  );
}

export default function Nilai() {
  const [scores, setScores] = useState(() =>
    Object.fromEntries(objectives.map((objective) => [objective.id, objective.companyScore])),
  );
  const [query, setQuery] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState(students[0].nisn);
  const [hasSaved, setHasSaved] = useState(false);
  const [isRevising, setIsRevising] = useState(false);
  const [hasUsedRevision, setHasUsedRevision] = useState(false);
  const [notice, setNotice] = useState("");

  const selectedStudent = students.find(
    (student) => student.nisn === selectedStudentId,
  );
  const visibleObjectives = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");

    return objectives.filter((objective) =>
      `${objective.id} ${objective.description} ${objective.achievement}`
        .toLocaleLowerCase("id-ID")
        .includes(normalizedQuery),
    );
  }, [query]);

  const rows = objectives.map((objective) => {
    const score = scores[objective.id];
    const numericScore = score === "" ? Number.NaN : Number(score);
    const isInvalid =
      !Number.isInteger(numericScore) || numericScore < 0 || numericScore > 100;
    const numericTeacherScore = Number(objective.teacherScore);
    const average = isInvalid
      ? null
      : objective.teacherScore !== null &&
          Number.isFinite(numericTeacherScore)
        ? Math.round((numericScore + numericTeacherScore) / 2)
        : numericScore;

    return { objective, score, isInvalid, average };
  });
  const visibleRows = rows.filter(({ objective }) =>
    visibleObjectives.some(
      (visibleObjective) => visibleObjective.id === objective.id,
    ),
  );
  const invalidCount = rows.filter((row) => row.isInvalid).length;
  const validAverages = rows
    .map((row) => row.average)
    .filter((average) => average !== null);
  const overallAverage = validAverages.length
    ? (
        validAverages.reduce((total, average) => total + average, 0) /
        validAverages.length
      ).toFixed(1)
    : "—";
  const isReadOnly = hasSaved && !isRevising;

  function updateScore(objectiveId, value) {
    setScores((currentScores) => ({ ...currentScores, [objectiveId]: value }));
    setNotice("");
  }

  function saveScores() {
    if (invalidCount > 0) {
      setNotice(`Perbaiki ${invalidCount} skor tidak valid sebelum menyimpan.`);
      return;
    }

    setHasSaved(true);
    setIsRevising(false);
    setNotice("Nilai berhasil disimpan.");
  }

  function reviseScores() {
    if (hasUsedRevision) {
      return;
    }

    setHasUsedRevision(true);
    setIsRevising(true);
    setNotice("Mode revisi aktif. Anda dapat memperbarui nilai satu kali.");
  }

  return (
    <div className="min-h-screen bg-white font-poppins text-[#131C18]">
      <SidebarPerusahaan />

      <main className="min-h-screen pb-20 md:pb-0 md:pl-[68px] lg:pl-[236px]">
        <header className="flex h-[60px] items-center justify-between border-b border-[#EAEFED] px-4 md:h-[68px] md:px-6 lg:px-8">
          <h1 className="hidden text-lg font-semibold md:block">Nilai</h1>
          <div className="flex items-center gap-3 md:hidden">
            <span className="text-base font-semibold text-[#14452F]">SIPKL</span>
            <span className="text-sm text-[#8B9891]" aria-hidden="true">
              /
            </span>
            <span className="text-sm font-semibold text-[#131C18]">Nilai</span>
          </div>
          <div className="flex items-center gap-3 md:gap-4">
            <SearchField
              value={query}
              onChange={setQuery}
              className="hidden w-[190px] md:flex lg:w-[260px]"
            />
            <button
              type="button"
              aria-label="Notifikasi penilaian"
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
          <section className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-[#131C18] md:text-[21px] lg:text-2xl">
                Penilaian Siswa
              </h2>
              <p className="mt-1 max-w-[720px] text-xs leading-5 text-[#5A6962] md:text-[13px]">
                Input skor IDUKA (0–100) dan deskripsi capaian untuk 4 Tujuan
                Pembelajaran. Revisi hanya dapat dilakukan satu kali.
              </p>
            </div>
            <p className="hidden shrink-0 text-xs text-[#8B9891] md:block">
              {selectedStudent?.name} · NISN {selectedStudent?.nisn} · 1 Okt – 31
              Des 2026
            </p>
          </section>

          <label className="flex h-11 min-w-0 items-center gap-2 rounded-md border border-[#DCE3DF] bg-white px-3 md:hidden">
            <span className="shrink-0 text-xs text-[#5A6962]">Pilih Siswa</span>
            <select
              value={selectedStudentId}
              onChange={(event) => setSelectedStudentId(event.target.value)}
              className="min-w-0 flex-1 appearance-none bg-transparent text-right text-xs font-medium text-[#131C18] outline-none"
              aria-label="Pilih siswa"
            >
              {students.map((student) => (
                <option key={student.nisn} value={student.nisn}>
                  {student.name} · {student.className}
                </option>
              ))}
            </select>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[#8B9891]"
              aria-hidden="true"
            />
          </label>

          <section aria-label="Daftar tujuan pembelajaran">
            <div className="hidden grid-cols-[minmax(240px,1.35fr)_118px_82px_92px_minmax(250px,1.75fr)] gap-4 border-y border-[#EAEFED] bg-[#F5F7F6] px-3 py-3 text-[10px] font-semibold tracking-[0.08em] text-[#8B9891] lg:grid">
              <span>TUJUAN PEMBELAJARAN</span>
              <span>IDUKA (0–100)</span>
              <span>GURU</span>
              <span>RATA-RATA</span>
              <span>DESKRIPSI CAPAIAN</span>
            </div>

            <div className="hidden divide-y divide-[#EAEFED] lg:block">
              {visibleRows.length ? (
                visibleRows.map(({ objective, score, isInvalid, average }) => (
                  <ScoreRow
                    key={objective.id}
                    objective={objective}
                    score={score}
                    average={average}
                    error={isInvalid}
                    disabled={isReadOnly}
                    onScoreChange={(value) => updateScore(objective.id, value)}
                  />
                ))
              ) : (
                <p className="py-6 text-sm text-[#8B9891]">
                  Tidak ada tujuan pembelajaran yang cocok dengan pencarian.
                </p>
              )}
            </div>

            <div className="hidden divide-y divide-[#EAEFED] md:block lg:hidden">
              {visibleRows.length ? (
                visibleRows.map(({ objective, score, isInvalid, average }) => (
                  <article key={objective.id} className="py-4">
                    <p className="text-[11px] font-semibold text-[#14452F]">
                      {objective.id}
                    </p>
                    <h3 className="mt-1 text-[13px] font-medium leading-5 text-[#131C18]">
                      {objective.description}
                    </h3>
                    <div className="mt-3 grid grid-cols-3 divide-x divide-[#EAEFED] border-y border-[#EAEFED] py-2.5">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-medium tracking-wide text-[#8B9891]">
                          IDUKA
                        </span>
                        <ScoreInput
                          label={`${objective.id}-tablet`}
                          value={score}
                          onChange={(value) => updateScore(objective.id, value)}
                          disabled={isReadOnly}
                          error={isInvalid}
                        />
                      </div>
                      <div className="flex flex-col gap-1 pl-3">
                        <span className="text-[10px] font-medium tracking-wide text-[#8B9891]">
                          GURU
                        </span>
                        <span className="text-[13px] text-[#5A6962]">
                          {objective.teacherScore ?? "Belum"}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1 pl-3">
                        <span className="text-[10px] font-medium tracking-wide text-[#8B9891]">
                          RATA
                        </span>
                        <span className="text-[13px] font-semibold text-[#131C18]">
                          {average === null ? "—" : average}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-[#5A6962]">
                      {objective.achievement}
                    </p>
                  </article>
                ))
              ) : (
                <p className="py-6 text-sm text-[#8B9891]">
                  Tidak ada tujuan pembelajaran yang cocok dengan pencarian.
                </p>
              )}
            </div>

            <div className="divide-y divide-[#EAEFED] md:hidden">
              {visibleRows.length ? (
                visibleRows.map(({ objective, score, isInvalid, average }) => (
                  <article key={objective.id} className="py-4">
                    <h3 className="text-[13px] font-medium leading-5 text-[#131C18]">
                      <span className="font-semibold text-[#14452F]">
                        {objective.id}
                      </span>
                      {" · "}
                      {objective.description}
                    </h3>
                    <div className="mt-3 grid grid-cols-[minmax(90px,1fr)_minmax(84px,0.8fr)_minmax(94px,1fr)] items-start gap-2">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-medium text-[#8B9891]">
                          Skor IDUKA
                        </span>
                        <ScoreInput
                          label={`${objective.id}-mobile`}
                          value={score}
                          onChange={(value) => updateScore(objective.id, value)}
                          disabled={isReadOnly}
                          error={isInvalid}
                        />
                      </div>
                      <p className="pt-5 text-xs text-[#5A6962]">
                        Guru: {objective.teacherScore ?? "Belum"}
                      </p>
                      <p className="pt-5 text-xs font-medium text-[#131C18]">
                        Rata-rata: {average === null ? "—" : average}
                      </p>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-[#5A6962]">
                      {objective.achievement}
                    </p>
                  </article>
                ))
              ) : (
                <p className="py-6 text-sm text-[#8B9891]">
                  Tidak ada tujuan pembelajaran yang cocok dengan pencarian.
                </p>
              )}
            </div>
          </section>

          <section className="flex flex-col gap-4 border-t border-[#EAEFED] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 sm:justify-start sm:gap-6">
                <p className="text-[13px] font-semibold text-[#131C18]">
                  Rata-rata keseluruhan
                </p>
                <p className="text-lg font-semibold text-[#14452F] md:text-xl">
                  {overallAverage}
                </p>
              </div>
              <p className="mt-1 text-[11px] text-[#8B9891]">
                {invalidCount
                  ? `Perbaiki ${invalidCount} skor tidak valid sebelum menyimpan.`
                  : "Setelah disimpan, nilai hanya dapat direvisi satu kali."}
              </p>
              {notice && (
                <p
                  role="status"
                  className={`mt-1 text-xs ${
                    notice.includes("berhasil") || notice.includes("revisi aktif")
                      ? "text-[#15683E]"
                      : "text-[#B42318]"
                  }`}
                >
                  {notice}
                </p>
              )}
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
              {hasSaved && !hasUsedRevision && (
                <button
                  type="button"
                  onClick={reviseScores}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#DCE3DF] px-4 text-xs font-medium text-[#14452F] transition-colors hover:bg-[#F5F7F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Revisi nilai
                </button>
              )}
              {hasSaved && !isRevising ? (
                <span className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#E8F5EE] px-4 text-xs font-medium text-[#15683E]">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Nilai tersimpan
                </span>
              ) : (
                <button
                  type="button"
                  onClick={saveScores}
                  disabled={invalidCount > 0}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#14452F] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1C5C3F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14452F] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#9BB8AA]"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {isRevising ? "Simpan revisi" : "Simpan nilai"}
                </button>
              )}
            </div>
          </section>

          <div className="hidden items-center gap-2 text-xs text-[#8B9891] md:flex">
            <Link
              href="/perusahaan/siswa"
              className="font-medium text-[#14452F] hover:underline"
            >
              Kembali ke daftar siswa
            </Link>
            <span aria-hidden="true">·</span>
            Periode penilaian 1 Okt – 31 Des 2026
          </div>
        </div>
      </main>
    </div>
  );
}

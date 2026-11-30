export const TUJUAN_PEMBELAJARAN = [
  {
    key: "tp1",
    no: 1,
    kode: "TP 1",
    label: "Menerapkan soft skills yang dibutuhkan dalam dunia kerja (tempat PKL)",
    ringkas: "Soft Skills & Etika Kerja",
    placeholderDeskripsi:
      "Contoh: Menunjukkan kedisiplinan, tanggung jawab, etika kerja, dan kolaborasi tim dengan sangat baik.",
  },
  {
    key: "tp2",
    no: 2,
    kode: "TP 2",
    label: "Menerapkan norma, POS, dan K3LH yang ada pada dunia kerja (tempat PKL)",
    ringkas: "Norma, POS & K3LH",
    placeholderDeskripsi:
      "Contoh: Mematuhi prosedur operasional standar (POS) perusahaan serta menerapkan prinsip K3LH secara konsisten.",
  },
  {
    key: "tp3",
    no: 3,
    kode: "TP 3",
    label: "Menerapkan kompetensi teknis yang sudah dipelajari di sekolah dan/atau baru dipelajari pada dunia kerja (tempat PKL)",
    ringkas: "Kompetensi Teknis Kejuruan",
    placeholderDeskripsi:
      "Contoh: Mampu menerapkan keterampilan teknis dan menuntaskan pekerjaan sesuai standar industri.",
  },
  {
    key: "tp4",
    no: 4,
    kode: "TP 4",
    label: "Memahami alur bisnis dunia kerja tempat PKL dan wawasan wirausaha",
    ringkas: "Alur Bisnis & Wawasan Wirausaha",
    placeholderDeskripsi:
      "Contoh: Memahami alur proses kerja perusahaan dan menunjukkan kemandirian serta wawasan wirausaha.",
  },
];

export const SKALA_SKOR = [
  {
    rentang: "86 - 100",
    huruf: "A",
    keterangan: "Sangat Baik",
    warna: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  {
    rentang: "75 - 85",
    huruf: "B",
    keterangan: "Baik",
    warna: "bg-sky-100 text-sky-800 border-sky-200",
  },
  {
    rentang: "60 - 74",
    huruf: "C",
    keterangan: "Cukup",
    warna: "bg-amber-100 text-amber-800 border-amber-200",
  },
  {
    rentang: "< 60",
    huruf: "D",
    keterangan: "Perlu Bimbingan",
    warna: "bg-rose-100 text-rose-800 border-rose-200",
  },
];

export function getPredikatPkl(skor) {
  if (skor === null || skor === undefined || skor === "" || Number.isNaN(Number(skor))) {
    return null;
  }
  const n = Number(skor);
  if (n >= 86) {
    return {
      huruf: "A",
      label: "Sangat Baik",
      warna: "bg-emerald-100 text-emerald-800 border-emerald-200",
    };
  }
  if (n >= 75) {
    return {
      huruf: "B",
      label: "Baik",
      warna: "bg-sky-100 text-sky-800 border-sky-200",
    };
  }
  if (n >= 60) {
    return {
      huruf: "C",
      label: "Cukup",
      warna: "bg-amber-100 text-amber-800 border-amber-200",
    };
  }
  return {
    huruf: "D",
    label: "Perlu Bimbingan",
    warna: "bg-rose-100 text-rose-800 border-rose-200",
  };
}

export function hitungRataTp(iduka, guru) {
  const hasIduka =
    iduka !== null && iduka !== undefined && iduka !== "" && !Number.isNaN(Number(iduka));
  const hasGuru =
    guru !== null && guru !== undefined && guru !== "" && !Number.isNaN(Number(guru));
  if (hasIduka && hasGuru) {
    return Math.round(((Number(iduka) + Number(guru)) / 2) * 10) / 10;
  }
  if (hasIduka) return Math.round(Number(iduka) * 10) / 10;
  if (hasGuru) return Math.round(Number(guru) * 10) / 10;
  return null;
}

export function hitungRekapKeseluruhan(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { rataIduka: null, rataGuru: null, rataAkhir: null };
  }
  const idukaVals = rows
    .map((r) => r.iduka)
    .filter((v) => v !== null && v !== undefined && v !== "" && !Number.isNaN(Number(v)))
    .map(Number);
  const guruVals = rows
    .map((r) => r.guru)
    .filter((v) => v !== null && v !== undefined && v !== "" && !Number.isNaN(Number(v)))
    .map(Number);
  const rataVals = rows
    .map((r) => hitungRataTp(r.iduka, r.guru))
    .filter((v) => v !== null);

  const avg = (arr) =>
    arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : null;

  return {
    rataIduka: avg(idukaVals),
    rataGuru: avg(guruVals),
    rataAkhir: avg(rataVals),
  };
}

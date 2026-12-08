const STORAGE_KEY = "sipkl_perusahaan_workspace_v2";

export function formatNomorWa(raw) {
  const str = String(raw || "");
  if (str === "+62") return "";
  let digits = str.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("62")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (!digits) return "+62 ";
  digits = digits.slice(0, 13);
  const part1 = digits.slice(0, 3);
  const part2 = digits.slice(3, 7);
  const part3 = digits.slice(7, 13);
  let formatted = `+62 ${part1}`;
  if (part2) formatted += `-${part2}`;
  if (part3) formatted += `-${part3}`;
  return formatted;
}

const DEFAULT_DATA = {
  mentors: [
    {
      id: 1,
      nama: "Budi Santoso, S.Kom",
      jabatan: "Lead Software Engineer",
      email: "budi.santoso@netviro.co.id",
      passwordSementara: false,
      noWa: "+62 812-7511-2233",
      kuotaIdeal: 5,
      status: "Aktif",
    },
    {
      id: 2,
      nama: "Rina Marlina, S.Ds",
      jabatan: "UI/UX & Product Designer",
      email: "rina.marlina@netviro.co.id",
      passwordSementara: false,
      noWa: "+62 813-6544-8899",
      kuotaIdeal: 5,
      status: "Aktif",
    },
    {
      id: 3,
      nama: "Dedi Kurniawan",
      jabatan: "Network & Infrastructure",
      email: "dedi.kurniawan@netviro.co.id",
      passwordSementara: true,
      noWa: "+62 852-7100-9988",
      kuotaIdeal: 5,
      status: "Aktif",
    },
  ],
  siswa: [
    {
      id: 101,
      nisn: "0071234501",
      nama: "yayaayaa",
      kelas: "XII PPLG 1",
      jurusan: "PPLG",
      mentorId: 1,
      guruPembimbing: "Ibu Siti Aminah, S.Pd",
      periode: "1 Jul 2026 - 30 Des 2026",
      status: "Aktif",
      progres: 45,
    },
    {
      id: 102,
      nisn: "0071234502",
      nama: "Nasyava ivana",
      kelas: "XII PPLG 1",
      jurusan: "PPLG",
      mentorId: 2,
      guruPembimbing: "Ibu Siti Aminah, S.Pd",
      periode: "1 Jul 2026 - 30 Des 2026",
      status: "Aktif",
      progres: 42,
    },
    {
      id: 103,
      nisn: "0071234503",
      nama: "Ahmad Rifai",
      kelas: "XII TKJ 2",
      jurusan: "TKJ",
      mentorId: null,
      guruPembimbing: "Bpk. Hendra Wijaya, S.T",
      periode: "1 Ags 2026 - 31 Jan 2027",
      status: "Aktif",
      progres: 15,
    },
  ],
  riwayatMentor: [],
};

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.mentors)) {
        parsed.mentors = parsed.mentors.map((m) => {
          const { nip, ...rest } = m;
          return {
            ...rest,
            noWa: formatNomorWa(m.noWa),
          };
        });
      }
      return parsed;
    }
  } catch {
    // abaikan error parse
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
  return DEFAULT_DATA;
}

function writeStore(nextData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
  window.dispatchEvent(new Event("perusahaan-data-changed"));
}

export function getMentorsPerusahaan() {
  const store = readStore();
  return store.mentors.map((m) => {
    const bimbingan = store.siswa.filter((s) => s.status === "Aktif" && s.mentorId === m.id);
    return {
      ...m,
      noWa: formatNomorWa(m.noWa),
      siswaCount: bimbingan.length,
      siswaList: bimbingan,
    };
  });
}

export function getSiswaPerusahaan() {
  const store = readStore();
  const mentorMap = new Map(store.mentors.map((m) => [m.id, m]));
  return store.siswa.map((s, idx) => {
    const mentor = s.mentorId ? mentorMap.get(s.mentorId) : null;
    return {
      ...s,
      sekolah: s.sekolah || "SMKN 2 Pekanbaru",
      guruNoWa: formatNomorWa(s.guruNoWa || (idx % 2 === 0 ? "081266778899" : "081377889900")),
      hadirHari: s.hadirHari ?? (s.mentorId ? 46 + idx : 12),
      totalHari: s.totalHari ?? (s.mentorId ? 48 : 14),
      jurnalDisetujui: s.jurnalDisetujui ?? (s.mentorId ? 36 + idx : 8),
      jurnalMenunggu: s.jurnalMenunggu ?? 2,
      mentorNama: mentor ? mentor.nama : "Belum ditentukan",
      mentorJabatan: mentor ? mentor.jabatan : "Menunggu pembagian HRD",
      mentorEmail: mentor ? mentor.email : "-",
      mentorNoWa: mentor ? formatNomorWa(mentor.noWa) : "-",
    };
  });
}

export function getRiwayatMentor() {
  return readStore().riwayatMentor || [];
}

export function tambahAkunMentor(payload) {
  const store = readStore();
  const baru = {
    id: Date.now(),
    nama: payload.nama.trim(),
    jabatan: payload.jabatan.trim(),
    email: payload.email.trim().toLowerCase(),
    passwordSementara: true,
    noWa: formatNomorWa(payload.noWa),
    kuotaIdeal: Number(payload.kuotaIdeal) || 5,
    status: "Aktif",
  };
  store.mentors.push(baru);
  writeStore(store);
  return baru;
}

export function editAkunMentor(id, payload) {
  const store = readStore();
  store.mentors = store.mentors.map((m) =>
    m.id === Number(id)
      ? {
          ...m,
          nama: payload.nama.trim(),
          jabatan: payload.jabatan.trim(),
          email: payload.email.trim().toLowerCase(),
          noWa: formatNomorWa(payload.noWa),
          kuotaIdeal: Number(payload.kuotaIdeal) || 5,
          passwordSementara: payload.resetPassword ? true : m.passwordSementara,
        }
      : m
  );
  writeStore(store);
}

export function toggleStatusMentor(id) {
  const store = readStore();
  store.mentors = store.mentors.map((m) =>
    m.id === Number(id)
      ? { ...m, status: m.status === "Aktif" ? "Nonaktif" : "Aktif" }
      : m
  );
  writeStore(store);
}

export function pindahMentorSiswa({ siswaIds, mentorBaruId, alasan = "Penyesuaian kuota bimbingan" }) {
  const store = readStore();
  const mentorBaru = store.mentors.find((m) => m.id === Number(mentorBaruId)) || null;
  const mentorMap = new Map(store.mentors.map((m) => [m.id, m]));

  store.siswa = store.siswa.map((s) => {
    if (!siswaIds.includes(s.id)) return s;
    const mentorLama = s.mentorId ? mentorMap.get(s.mentorId) : null;

    store.riwayatMentor.unshift({
      id: `${Date.now()}-${s.id}`,
      tanggal: new Date().toISOString(),
      siswaId: s.id,
      siswaNama: s.nama,
      mentorLama: mentorLama ? mentorLama.nama : "Belum ditentukan",
      mentorBaru: mentorBaru ? mentorBaru.nama : "Belum ditentukan",
      alasan,
    });

    return {
      ...s,
      mentorId: mentorBaru ? mentorBaru.id : null,
    };
  });

  writeStore(store);
}

export function ringkasanPerusahaan() {
  const siswa = getSiswaPerusahaan();
  const mentors = getMentorsPerusahaan();
  const aktif = siswa.filter((s) => s.status === "Aktif");

  const mentorAktif = mentors.filter((m) => m.status === "Aktif").length;
  const belumAdaMentor = aktif.filter((s) => !s.mentorId).length;
  const sudahTerbagi = aktif.length - belumAdaMentor;
  const rataProgres = aktif.length
    ? Math.round(aktif.reduce((acc, s) => acc + Number(s.progres || 0), 0) / aktif.length)
    : 0;

  return {
    siswaAktif: aktif.length,
    totalSiswa: siswa.length,
    mentorAktif,
    totalMentor: mentors.length,
    belumAdaMentor,
    sudahTerbagi,
    rataProgres,
    totalRiwayat: (readStore().riwayatMentor || []).length,
  };
}

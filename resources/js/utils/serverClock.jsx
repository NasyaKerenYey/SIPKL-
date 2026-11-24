// Jam acuan aplikasi. Spesifikasi 1.4: waktu absensi harus dari server, bukan jam HP.
//
// Sekarang jamnya masih mengikuti perangkat saat halaman dibuka. Setelah backend ada,
// panggil syncServerClock(waktuServerISO) sekali saat aplikasi dibuka (mis. dari respons login).
// Sesudah itu serverNow() berjalan dengan penghitung monotonik, jadi mengubah jam HP
// di tengah jalan tidak lagi mempengaruhi waktu absensi.

let base = { server: Date.now(), perf: performance.now() };

export const syncServerClock = (serverTimeISO) => {
  const t = new Date(serverTimeISO).getTime();
  if (!Number.isNaN(t)) base = { server: t, perf: performance.now() };
};

export const serverNow = () => new Date(base.server + (performance.now() - base.perf));
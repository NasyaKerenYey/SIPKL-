import React, { useEffect, useRef, useState } from "react";
import { Camera, RotateCcw } from "lucide-react";
import { fileToCompressedDataUrl, resizeToDataUrl } from "../../utils/attendance";

function PhotoCapture({ photo, onChange, label, required = false, allowGallery = false }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileRef = useRef(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [error, setError] = useState("");

  const hasCamera = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
  // Tombol file muncul kalau galeri diizinkan, atau kamera tidak tersedia/ditolak
  const showFileButton = allowGallery || !hasCamera || cameraFailed;

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  // Matikan kamera saat komponen ditutup
  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  // Pasang stream ke <video> setelah elemennya muncul
  useEffect(() => {
    if (cameraOn && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOn]);

  const startCamera = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
    } catch {
      setCameraFailed(true);
      setError("Kamera tidak bisa dibuka. Izinkan akses kamera di browser, atau gunakan tombol di bawah.");
    }
  };

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    onChange(resizeToDataUrl(v, v.videoWidth, v.videoHeight));
    stopCamera();
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // supaya file yang sama bisa dipilih ulang
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("File harus berupa gambar.");
    try {
      setError("");
      onChange(await fileToCompressedDataUrl(file));
    } catch {
      setError("Gagal memproses foto.");
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">{label}</span>
        {required && <span className="text-[10px] font-bold text-rose-600">WAJIB</span>}
      </div>

      <div className="aspect-[4/3] w-full bg-slate-900 rounded-2xl overflow-hidden flex items-center justify-center">
        {photo ? (
          <img src={photo} alt="Hasil foto" className="w-full h-full object-cover" />
        ) : cameraOn ? (
          <video ref={videoRef} playsInline muted autoPlay className="w-full h-full object-cover -scale-x-100" />
        ) : (
          <div className="text-center text-slate-400 px-4">
            <Camera className="w-8 h-8 mx-auto mb-1" />
            <p className="text-[11px]">Belum ada foto</p>
          </div>
        )}
      </div>

      {error && <p className="text-[11px] font-medium text-rose-600">{error}</p>}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture={allowGallery ? undefined : "user"}
        onChange={handleFile}
        className="hidden"
      />

      <div className="flex gap-2">
        {photo ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Foto Ulang
          </button>
        ) : cameraOn ? (
          <>
            <button
              type="button"
              onClick={capture}
              className="flex-1 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" /> Ambil Foto
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
            >
              Batal
            </button>
          </>
        ) : (
          <>
            {hasCamera && (
              <button
                type="button"
                onClick={startCamera}
                className="flex-1 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" /> Buka Kamera
              </button>
            )}
            {showFileButton && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
              >
                {hasCamera ? "Pilih dari Galeri" : "Ambil Foto"}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default PhotoCapture;
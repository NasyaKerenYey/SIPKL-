import React, { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, RotateCcw } from "lucide-react";
import { fileToCompressedDataUrl, resizeToDataUrl } from "../../utils/attendance";

function PhotoCapture({ photo, onChange, label, required = false, allowGallery = false }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileRef = useRef(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [facingMode, setFacingMode] = useState(allowGallery ? "environment" : "user");
  const [error, setError] = useState("");

  const hasCamera = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
  const showFileButton = allowGallery || !hasCamera || cameraFailed;
  const isFrontCamera = facingMode === "user";

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  useEffect(() => {
    if (cameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOn]);

  const startCamera = async (targetMode = facingMode) => {
    setError("");
    streamRef.current?.getTracks().forEach((t) => t.stop());
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: targetMode },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setFacingMode(targetMode);
      setCameraOn(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
    } catch {
      setCameraFailed(true);
      setError("Kamera tidak bisa dibuka. Izinkan akses kamera di browser, atau gunakan tombol di bawah.");
    }
  };

  const switchCamera = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((d) => d.kind === "videoinput");
      if (videoInputs.length < 2) {
        setError("Perangkat ini hanya memiliki 1 kamera.");
        return;
      }
    } catch {
      /* lanjut coba ganti mode kamera */
    }
    const nextMode = facingMode === "user" ? "environment" : "user";
    await startCamera(nextMode);
  };

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    onChange(resizeToDataUrl(v, v.videoWidth, v.videoHeight, { mirror: isFrontCamera }));
    stopCamera();
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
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

      <div className="relative aspect-[4/3] w-full bg-slate-900 rounded-2xl overflow-hidden flex items-center justify-center">
        {photo ? (
          <img src={photo} alt="Hasil foto" className="w-full h-full object-cover" />
        ) : cameraOn ? (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`w-full h-full object-cover ${isFrontCamera ? "-scale-x-100" : ""}`}
            />
            <button
              type="button"
              onClick={switchCamera}
              title="Ganti kamera depan/belakang"
              aria-label="Ganti kamera depan atau belakang"
              className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900/70 hover:bg-slate-900/90 text-white px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-xs transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isFrontCamera ? "Depan" : "Belakang"}</span>
            </button>
          </>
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
        capture={allowGallery ? "environment" : "user"}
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
                onClick={() => startCamera(facingMode)}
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
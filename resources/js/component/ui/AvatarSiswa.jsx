import React, { useEffect, useState } from "react";

export function getInisialSiswa(nama) {
  return (
    String(nama || "S")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "S"
  );
}

export default function AvatarSiswa({
  nama,
  foto,
  className = "h-9 w-9 rounded-full bg-emerald-50 text-xs font-bold text-emerald-700",
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [foto]);

  const showImg = Boolean(foto) && !imgError;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`}
    >
      {showImg ? (
        <img
          src={foto}
          alt={nama || "Foto siswa"}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        getInisialSiswa(nama)
      )}
    </span>
  );
}
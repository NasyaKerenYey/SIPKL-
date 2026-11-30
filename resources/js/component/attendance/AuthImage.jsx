import React, { useEffect, useState } from "react";
import { getToken } from "../../utils/api";

const BASE = import.meta.env.VITE_API_URL || "";

function AuthImage({ src, alt = "", className = "" }) {
  const isProtectedApi = typeof src === "string" && src.startsWith("/api/");
  const [blobUrl, setBlobUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!isProtectedApi) {
      setBlobUrl(null);
      return;
    }
    let active = true;
    let objectUrl = null;
    const token = getToken();

    fetch(BASE + src, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat gambar");
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src, isProtectedApi]);

  if (!src || failed) return null;
  const resolvedSrc = isProtectedApi ? blobUrl : src;
  if (!resolvedSrc) return <div className={`animate-pulse bg-slate-800 ${className}`} />;

  return <img src={resolvedSrc} alt={alt} className={className} onError={() => setFailed(true)} />;
}

export default AuthImage;

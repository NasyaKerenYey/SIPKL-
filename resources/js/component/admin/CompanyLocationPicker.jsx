import { useEffect, useRef, useState } from "react";
import { ExternalLink, Link2, MapPin, Search } from "lucide-react";

const DEFAULT_LAT = 0.507068;
const DEFAULT_LNG = 101.447779;

function ensureLeafletAssets() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.L) return Promise.resolve(window.L);

  if (!document.getElementById("leaflet-css")) {
    const link = document.createElement("link");
    link.id = "leaflet-css";
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);
  }

  if (window.__leafletLoadingPromise) {
    return window.__leafletLoadingPromise;
  }

  window.__leafletLoadingPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById("leaflet-js");
    if (existing && window.L) {
      resolve(window.L);
      return;
    }
    const script = document.createElement("script");
    script.id = "leaflet-js";
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = reject;
    document.body.appendChild(script);
  });

  return window.__leafletLoadingPromise;
}

function parseGoogleMapsCoords(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;

  // Pola 1: !3dLAT!4dLNG (pin tempat spesifik di URL Google Maps)
  const dataPin = text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (dataPin) {
    return { lat: Number(dataPin[1]), lng: Number(dataPin[2]) };
  }

  // Pola 2: @LAT,LNG (viewport / koordinat URL Google Maps)
  const atMatch = text.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  if (atMatch) {
    return { lat: Number(atMatch[1]), lng: Number(atMatch[2]) };
  }

  // Pola 3: ?q=LAT,LNG atau query=LAT,LNG atau ll=LAT,LNG
  const queryMatch = text.match(/[?&](?:q|query|ll)=(-?\d+\.\d+)(?:%2C|,)\s*(-?\d+\.\d+)/i);
  if (queryMatch) {
    return { lat: Number(queryMatch[1]), lng: Number(queryMatch[2]) };
  }

  // Pola 4: Koordinat langsung "0.507068, 101.447779"
  const pairMatch = text.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
  if (pairMatch) {
    return { lat: Number(pairMatch[1]), lng: Number(pairMatch[2]) };
  }

  return null;
}

export default function CompanyLocationPicker({
  latitude,
  longitude,
  radius,
  onChangeCoords,
  onChangeRadius,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [gmapsInput, setGmapsInput] = useState("");
  const [helperMsg, setHelperMsg] = useState("");

  const numericLat = Number.isFinite(Number(latitude)) && latitude !== "" ? Number(latitude) : DEFAULT_LAT;
  const numericLng = Number.isFinite(Number(longitude)) && longitude !== "" ? Number(longitude) : DEFAULT_LNG;
  const numericRadius = Math.max(10, Number(radius) || 100);

  useEffect(() => {
    let cancelled = false;

    ensureLeafletAssets()
      .then((L) => {
        if (cancelled || !L || !mapContainerRef.current || mapInstanceRef.current) return;

        const map = L.map(mapContainerRef.current, {
          center: [numericLat, numericLng],
          zoom: 16,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        }).addTo(map);

        const marker = L.marker([numericLat, numericLng], { draggable: true }).addTo(map);
        const circle = L.circle([numericLat, numericLng], {
          radius: numericRadius,
          color: "#0284c7",
          fillColor: "#38bdf8",
          fillOpacity: 0.18,
          weight: 2,
        }).addTo(map);

        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          onChangeCoords(pos.lat.toFixed(6), pos.lng.toFixed(6));
        });

        map.on("click", (e) => {
          onChangeCoords(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6));
        });

        mapInstanceRef.current = map;
        markerRef.current = marker;
        circleRef.current = circle;

        setTimeout(() => {
          map.invalidateSize();
        }, 150);
      })
      .catch(() => {
        setHelperMsg("Peta gagal dimuat. Anda tetap dapat menempel koordinat atau link Google Maps di bawah.");
      });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
        circleRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !markerRef.current || !circleRef.current) return;
    if (
      Number.isNaN(numericLat) ||
      numericLat < -90 ||
      numericLat > 90 ||
      Number.isNaN(numericLng) ||
      numericLng < -180 ||
      numericLng > 180
    ) {
      return;
    }
    const latLng = [numericLat, numericLng];
    markerRef.current.setLatLng(latLng);
    circleRef.current.setLatLng(latLng);
    circleRef.current.setRadius(numericRadius);
    mapInstanceRef.current.panTo(latLng, { animate: true });
  }, [numericLat, numericLng, numericRadius]);

  async function handleSearchPlace() {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setHelperMsg("");
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=id&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: { "Accept-Language": "id" },
      });
      const data = await res.json();
      setSearchResults(Array.isArray(data) ? data : []);
      if (!Array.isArray(data) || data.length === 0) {
        setHelperMsg("Lokasi tidak ditemukan. Coba tambah nama kota (misal: Sudirman Pekanbaru) atau tempel link Google Maps.");
      }
    } catch {
      setHelperMsg("Pencarian alamat gagal. Gunakan klik pin pada peta atau tempel link Google Maps.");
    } finally {
      setSearching(false);
    }
  }

  function handleApplyGmapsLink() {
    const parsed = parseGoogleMapsCoords(gmapsInput);
    if (!parsed || parsed.lat < -90 || parsed.lat > 90 || parsed.lng < -180 || parsed.lng > 180) {
      setHelperMsg(
        "Link Google Maps belum memuat koordinat. Buka lokasi di Google Maps lalu salin URL lengkap dari address bar browser."
      );
      return;
    }
    setHelperMsg("Koordinat berhasil diambil dari Google Maps dan pin peta diperbarui.");
    onChangeCoords(parsed.lat.toFixed(6), parsed.lng.toFixed(6));
  }

  const gmapsPreviewUrl = `https://www.google.com/maps?q=${numericLat},${numericLng}`;

  return (
    <div className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-bold text-slate-800">Titik Lokasi Kantor DUDI & Radius Geofencing</p>
          <p className="text-[11px] text-slate-500">
            Cari alamat, tempel link Google Maps, atau klik langsung pada peta untuk menaruh pin kantor.
          </p>
        </div>
        <a
          href={gmapsPreviewUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-xl border border-sky-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-50"
        >
          <ExternalLink className="h-3 w-3" />
          Cek di Google Maps
        </a>
      </div>

      {/* Cari Alamat / Lokasi */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="relative">
          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSearchPlace();
                  }
                }}
                placeholder="Cari nama tempat / jalan..."
                className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pr-2.5 pl-8 text-[11px] text-slate-800"
              />
            </div>
            <button
              type="button"
              onClick={handleSearchPlace}
              disabled={searching}
              className="rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {searching ? "..." : "Cari"}
            </button>
          </div>

          {searchResults.length > 0 && (
            <div className="mt-1.5 max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              {searchResults.map((item) => (
                <button
                  key={item.place_id}
                  type="button"
                  onClick={() => {
                    onChangeCoords(Number(item.lat).toFixed(6), Number(item.lon).toFixed(6));
                    setSearchResults([]);
                    setHelperMsg(`Pin dipindahkan ke: ${item.display_name}`);
                  }}
                  className="flex w-full items-start gap-1.5 border-b border-slate-100 px-2.5 py-2 text-left text-[11px] text-slate-700 last:border-b-0 hover:bg-sky-50"
                >
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-sky-600" />
                  <span className="line-clamp-2">{item.display_name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tempel Link Google Maps */}
        <div className="flex gap-1.5">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={gmapsInput}
              onChange={(e) => setGmapsInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleApplyGmapsLink();
                }
              }}
              placeholder="Tempel link Google Maps / lat,lng..."
              className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pr-2.5 pl-8 text-[11px] text-slate-800"
            />
          </div>
          <button
            type="button"
            onClick={handleApplyGmapsLink}
            className="rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-50"
          >
            Ambil Titik
          </button>
        </div>
      </div>

      {helperMsg && (
        <p className="rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-[11px] text-slate-700">
          {helperMsg}
        </p>
      )}

      {/* Peta Interaktif */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
        <div ref={mapContainerRef} className="h-56 w-full z-0" />
      </div>

      {/* Input Koordinat & Radius */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block font-semibold text-slate-700">Latitude *</label>
          <input
            type="text"
            value={latitude}
            onChange={(e) => onChangeCoords(e.target.value, longitude)}
            placeholder="0.507068"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-slate-800"
            required
          />
        </div>

        <div>
          <label className="mb-1 block font-semibold text-slate-700">Longitude *</label>
          <input
            type="text"
            value={longitude}
            onChange={(e) => onChangeCoords(latitude, e.target.value)}
            placeholder="101.447779"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-slate-800"
            required
          />
        </div>

        <div>
          <label className="mb-1 block font-semibold text-slate-700">Radius Absensi (m)</label>
          <input
            type="number"
            min={10}
            max={5000}
            value={radius}
            onChange={(e) => onChangeRadius(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800"
          />
        </div>
      </div>
    </div>
  );
}

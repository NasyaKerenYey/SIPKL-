import { useState, useEffect, useRef } from "react";
import {
    MoveRight,
    MoveLeft,
    GraduationCap,
    Building2,
    Users,
} from "lucide-react";

import CountUpModule from "react-countup";
const CountUp = CountUpModule.default ?? CountUpModule;
import { useNavigate } from "../../utils/router";
import { isLoggedIn } from "../../utils/auth";

import Banner from "../../assets/gedungskanda.png";
import Logo from "../../assets/logo sipkl.png";
import Yellow from "../../assets/yellow line.png";
import Attendance from "../../assets/Attendance.png";
import Journal from "../../assets/Journal.png";
import Assessment from "../../assets/Assessment.png";

const featureImages = [
    {
        id: 1,
        src: Attendance,
        alt: "Presensi Digital",
        title: "Presensi Digital",
        subtitle: "Akses kemudahan presensi harian secara cepat dan akurat.",
    },
    {
        id: 2,
        src: Journal,
        alt: "Jurnal Kegiatan",
        title: "Jurnal Kegiatan",
        subtitle: "Isi laporan kegiatan harian langsung dari HP.",
    },
    {
        id: 3,
        src: Assessment,
        alt: "Penilaian Transparan",
        title: "Penilaian Transparan",
        subtitle: "Integrasi penilaian industri & guru dalam satu portal.",
    },
];

const cards = [
    {
        id: 1,
        title: "LOGIN AKUN",
        subtitle:
            "Masuk menggunakan NISN atau email terdaftar untuk mengakses portal SIPKL.",
        color: "bg-sky-400",
    },
    {
        id: 2,
        title: "ISI JURNAL & PRESENSI",
        subtitle:
            "Catat kehadiran harian dan isi laporan kegiatan PKL secara berkala.",
        color: "bg-rose-400",
    },
    {
        id: 3,
        title: "VERIFIKASI & PENILAIAN",
        subtitle:
            "Pantau verifikasi jurnal dan akumulasi nilai dari guru pembimbing serta industri.",
        color: "bg-yellow-400",
    },
];

/* ------------------------------------------------------------------
   Reveal: pengganti AOS. Elemen muncul (fade + naik sedikit) saat masuk layar.
   Memakai IntersectionObserver, jadi tidak bergantung pada event scroll window
   dan tetap akurat walau layout bergeser karena gambar besar.
------------------------------------------------------------------- */
const REVEAL_MS = 700;

function Reveal({
    as: Tag = "div",
    delay = 0,
    className = "",
    children,
    ...rest
}) {
    const ref = useRef(null);
    const [phase, setPhase] = useState("hidden"); // hidden -> shown -> done

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const reduceMotion = window.matchMedia?.(
            "(prefers-reduced-motion: reduce)",
        ).matches;
        if (reduceMotion || typeof IntersectionObserver === "undefined") {
            setPhase("done");
            return;
        }

        let timer;
        const io = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                io.disconnect();
                setPhase("shown");
                // Setelah animasi selesai, lepas class & delay agar tidak mengganggu efek hover
                timer = setTimeout(
                    () => setPhase("done"),
                    delay + REVEAL_MS + 50,
                );
            },
            { threshold: 0.1 },
        );
        io.observe(el);

        return () => {
            io.disconnect();
            clearTimeout(timer);
        };
    }, [delay]);

    const phaseClass =
        phase === "hidden"
            ? "opacity-0 translate-y-6 transition-all duration-700 ease-out"
            : phase === "shown"
              ? "opacity-100 translate-y-0 transition-all duration-700 ease-out"
              : "";

    return (
        <Tag
            ref={ref}
            className={`${phaseClass} ${className}`}
            style={
                phase === "shown"
                    ? { transitionDelay: `${delay}ms` }
                    : undefined
            }
            {...rest}
        >
            {children}
        </Tag>
    );
}

function LandingPage() {
    const navigate = useNavigate();

    const handleAuthNavigation = () => navigate("/login");

    const [visibleCount, setVisibleCount] = useState(1);

    function handleNext() {
        setVisibleCount((current) => Math.min(current + 1, cards.length));
    }

    function handlePrev() {
        setVisibleCount((current) => Math.max(current - 1, 1));
    }

    return (
        <div className="bg-gray-50 w-full flex flex-col items-center overflow-x-clip">
            {/* 1. HERO SECTION */}
            <section className="bg-gray-50 w-full flex flex-col items-center justify-center">
                <div className="relative text-center max-w-10xl w-full">
                    {/* Banner Gedung */}
                    <img
                        src={Banner}
                        alt="Banner SMKN 2 Pekanbaru"
                        decoding="async"
                        className="w-full h-[220px] sm:h-[380px] md:h-[480px] lg:h-[580px] z-10 flex items-center justify-center max-w-10xl opacity-80 mb-8 rounded-b-4xl shadow-lg shadow-gray-400/20 object-cover"
                    />

                    <div className="absolute z-40 top-0 mt-16 sm:mt-34 md:mt-44 -left-4 sm:-left-6 bg-white rounded-r-full shadow-lg w-48 h-20 sm:w-64 sm:h-24 md:w-80 md:h-32 lg:w-96 lg:h-36 flex items-center justify-center px-6">
                        <img
                            src={Logo}
                            alt="Logo Sipkl"
                            className="max-h-12 sm:max-h-16 md:max-h-20 w-auto object-contain"
                        />
                    </div>
                </div>
            </section>

            {/* Text Jembatan Digital */}
            <section className="w-full">
                <div className="mt-10 sm:mt-16 md:mt-24 lg:mt-28 flex flex-col items-center px-4 max-w-7xl mx-auto text-center">
                    <Reveal
                        as="h1"
                        className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl 2xl:text-7xl font-extrabold font-poppins leading-tight text-slate-900 tracking-tight mb-4 sm:mb-6"
                    >
                        Jembatan Digital Menuju
                        <br />
                        Dunia Kerja Nyata.
                    </Reveal>
                    <Reveal
                        as="p"
                        delay={100}
                        className="font-poppins text-xs sm:text-base md:text-lg lg:text-xl 2xl:text-2xl text-gray-600 font-normal leading-relaxed mb-6 sm:mb-8 max-w-2xl lg:max-w-4xl"
                    >
                        Akses kemudahan presensi, laporan jurnal harian, hingga
                        <br className="hidden sm:inline" />
                        integrasi penilaian industri dalam satu platform modern.
                    </Reveal>
                    <Reveal
                        as="button"
                        delay={200}
                        onClick={handleAuthNavigation}
                        className="text-xs sm:text-sm md:text-base lg:text-lg 2xl:text-xl px-6 py-3 sm:px-10 sm:py-4 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold font-poppins rounded-full shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer"
                    >
                        Mulai Sekarang
                    </Reveal>
                </div>
            </section>

            {/* 2. FITUR UNGGULAN */}
            <section className="relative top-20 w-full h-[1100px] sm:h-[1180px]">
                <Reveal
                    as="h1"
                    className="top-20 sm:mt-64 md:mt-80 lg:mt-36 z-50 flex items-center justify-center text-2xl md:text-4xl lg:text-6xl font-extrabold font-poppins leading-snug text-slate-900 tracking-tight mb-8"
                >
                    Fitur Unggulan
                </Reveal>

                <div className="relative w-full">
                    <img
                        src={Yellow}
                        alt="yl"
                        decoding="async"
                        className="w-full h-full object-cover scale-120 md:scale-120 rotate-3 -mt-20 md:-mt-50 transition-transform duration-300"
                    />

                    <div className="absolute top-30 md:top-60 left-0 right-0 w-full max-w-6xl mx-auto px-4 grid grid-cols-1 sm:grid-cols-3 gap-10 md:gap-20 justify-items-center">
                        {featureImages.map((item, i) => (
                            <Reveal
                                key={item.id}
                                delay={i * 120}
                                className="flex flex-col items-center -mt-8"
                            >
                                <img
                                    src={item.src}
                                    alt={item.alt}
                                    decoding="async"
                                    className="w-50 lg:w-80 h-auto rounded-4xl object-cover shadow-md"
                                />

                                <p className="mt-4 font-bold text-center text-sm sm:text-base md:text-lg text-slate-800 font-poppins">
                                    {item.title}
                                </p>

                                <p className="mt-2 mb-4 mx-auto max-w-[280px] text-center font-poppins text-slate-800 text-xs sm:max-w-none">
                                    {item.subtitle}
                                </p>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            {/* 3. HOW IT WORKS */}
            <section className="relative -top-40 w-full py-12 sm:py-20 lg:py-28 flex flex-col items-center">
                <Reveal
                    as="h2"
                    className="text-2xl sm:text-4xl lg:text-5xl 2xl:text-6xl font-extrabold font-poppins text-slate-900 mb-6 lg:mb-10 text-center"
                >
                    How It Works
                </Reveal>

                {/* Tombol Navigasi Panah */}
                <Reveal
                    delay={100}
                    className="flex items-center justify-center gap-4 mb-8 lg:mb-12"
                >
                    <button
                        onClick={handlePrev}
                        disabled={visibleCount <= 1}
                        className={`p-3 lg:p-4 rounded-full text-white transition-all cursor-pointer ${
                            visibleCount <= 1
                                ? "bg-emerald-300 cursor-not-allowed"
                                : "bg-emerald-600 hover:bg-emerald-700 active:scale-95 shadow-md"
                        }`}
                    >
                        <MoveLeft className="w-5 h-5 lg:w-7 lg:h-7" />
                    </button>
                    <button
                        onClick={handleNext}
                        disabled={visibleCount >= cards.length}
                        className={`p-3 lg:p-4 rounded-full text-white transition-all cursor-pointer ${
                            visibleCount >= cards.length
                                ? "bg-emerald-300 cursor-not-allowed"
                                : "bg-emerald-600 hover:bg-emerald-700 active:scale-95 shadow-md"
                        }`}
                    >
                        <MoveRight className="w-5 h-5 lg:w-7 lg:h-7" />
                    </button>
                </Reveal>

                {/* Carousel Overlapping Cards */}
                <Reveal
                    delay={200}
                    className="relative mx-auto h-[240px] sm:h-[300px] md:h-[350px] lg:h-[420px] 2xl:h-[480px] w-full max-w-[340px] sm:max-w-[500px] md:max-w-[650px] lg:max-w-[850px] 2xl:max-w-[1100px] overflow-hidden px-2"
                >
                    {cards.map((card, index) => {
                        const isVisible = index < visibleCount;

                        return (
                            <div
                                key={card.id}
                                className={`absolute top-0 h-[210px] sm:h-[260px] md:h-[310px] lg:h-[370px] 2xl:h-[420px] rounded-[28px] sm:rounded-[35px] lg:rounded-[45px] p-5 sm:p-8 md:p-10 lg:p-14
                  transition-all duration-500 ease-in-out shadow-xl flex flex-col justify-between
                  ${card.color}`}
                                style={{
                                    left: `calc(8px + (${index} * clamp(40px, 9vw, 120px)))`,
                                    width: `calc(100% - 16px - (${index} * clamp(40px, 9vw, 120px)))`,
                                    zIndex: index + 1,
                                    transform: isVisible
                                        ? "translateX(0)"
                                        : "translateX(120%)",
                                    opacity: isVisible ? 1 : 0,
                                    pointerEvents: isVisible ? "auto" : "none",
                                }}
                            >
                                <div>
                                    <span className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl 2xl:text-7xl font-black font-poppins text-white block mb-1 lg:mb-3">
                                        {index + 1}
                                    </span>
                                    <h3 className="text-sm sm:text-lg md:text-xl lg:text-3xl 2xl:text-4xl font-extrabold font-poppins text-white leading-snug">
                                        {card.title}
                                    </h3>
                                </div>

                                <p className="text-xs sm:text-sm lg:text-lg 2xl:text-xl font-poppins text-white/95 leading-relaxed">
                                    {card.subtitle}
                                </p>
                            </div>
                        );
                    })}
                </Reveal>

                {/* Indikator Titik */}
                <div className="flex items-center gap-2 mt-6">
                    {cards.map((_, idx) => (
                        <div
                            key={idx}
                            className={`transition-all duration-300 rounded-full ${
                                visibleCount === idx + 1
                                    ? "w-6 sm:w-8 h-2 sm:h-2.5 bg-slate-700"
                                    : "w-2 sm:w-2.5 h-2 sm:h-2.5 bg-slate-300"
                            }`}
                        />
                    ))}
                </div>
            </section>

            {/* 4. STATISTIK (Dinaikkan Ke Atas dengan Margin Negatif) */}
            <section className="-mt-16 sm:-mt-24 lg:-mt-32 py-8 sm:py-12 w-full max-w-4xl lg:max-w-5xl 2xl:max-w-6xl mx-auto px-4 relative z-20">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 lg:gap-8 justify-items-center">
                    {/* Card 1: Siswa Terdaftar */}
                    <Reveal className="bg-white p-6 sm:p-8 lg:p-10 w-full max-w-sm rounded-3xl border border-slate-200/60 shadow-md hover:shadow-lg transition-all flex flex-col items-center text-center">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-full bg-emerald-800 text-white flex items-center justify-center mb-2 lg:mb-3">
                            <GraduationCap className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10" />
                        </div>
                        <h3 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 font-poppins tracking-tight">
                            <CountUp
                                end={700}
                                duration={2.5}
                                enableScrollSpy
                                scrollSpyOnce
                            />
                            +
                        </h3>
                        <p className="text-xs sm:text-sm md:text-base font-semibold text-slate-600 mt-1 font-poppins">
                            Siswa Terdaftar
                        </p>
                    </Reveal>

                    {/* Card 2: Mitra Industri */}
                    <Reveal
                        delay={120}
                        className="bg-white p-6 sm:p-8 lg:p-10 w-full max-w-sm rounded-3xl border border-slate-200/60 shadow-md hover:shadow-lg transition-all flex flex-col items-center text-center"
                    >
                        <div className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-full bg-emerald-800 text-white flex items-center justify-center mb-2 lg:mb-3">
                            <Building2 className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10" />
                        </div>
                        <h3 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 font-poppins tracking-tight">
                            <CountUp
                                end={52}
                                duration={2.5}
                                enableScrollSpy
                                scrollSpyOnce
                            />
                            +
                        </h3>
                        <p className="text-xs sm:text-sm md:text-base font-semibold text-slate-600 mt-1 font-poppins">
                            Mitra Industri
                        </p>
                    </Reveal>

                    {/* Card 3: Pembimbing Sekolah */}
                    <Reveal
                        delay={240}
                        className="bg-white p-6 sm:p-8 lg:p-10 w-full max-w-sm rounded-3xl border border-slate-200/60 shadow-md hover:shadow-lg transition-all flex flex-col items-center text-center"
                    >
                        <div className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-full bg-emerald-800 text-white flex items-center justify-center mb-2 lg:mb-3">
                            <Users className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10" />
                        </div>
                        <h3 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 font-poppins tracking-tight">
                            <CountUp
                                end={100}
                                duration={2.5}
                                enableScrollSpy
                                scrollSpyOnce
                            />
                            +
                        </h3>
                        <p className="text-xs sm:text-sm md:text-base font-semibold text-slate-600 mt-1 font-poppins">
                            Pembimbing Sekolah
                        </p>
                    </Reveal>
                </div>
            </section>

            {/* 5. BANNER CTA */}
            <section className="top-40 w-full max-w-4xl lg:max-w-5xl 2xl:max-w-6xl mx-auto px-4 -mb-16 sm:-mb-20 relative z-50">
                <Reveal className="bg-emerald-800 text-white rounded-4xl p-6 sm:p-10 lg:p-12 flex flex-col items-center text-center shadow-xl border-4 border-white">
                    <h2 className="text-xl sm:text-2xl lg:text-5xl font-extrabold font-poppins mb-2">
                        Siap Memulai Kegiatan PKL?
                    </h2>
                    <p className="text-xs sm:text-sm lg:text-lg text-emerald-100 font-poppins mb-6 max-w-md">
                        Masuk ke akunmu sekarang untuk mencatat presensi dan
                        mengisi jurnal harian.
                    </p>
                    <button
                        className="px-6 py-2.5 text-xs sm:text-sm font-semibold border border-white rounded-full hover:bg-white hover:text-emerald-800 transition-all cursor-pointer"
                        onClick={handleAuthNavigation}
                    >
                        Masuk ke Sistem
                    </button>
                </Reveal>
            </section>
        </div>
    );
}

export default LandingPage;

import GuruLayout from "../../layout/GuruLayout";
import { useState } from "react";
import { getGuruSession } from "../../../utils/guruAuth";
import GantiPasswordForm from "../../guru/GantiPasswordForm";
import { Card, PageHeader, Tabs, useGuruToast } from "../../guru/ui";

const TABS = [
    { key: "biodata", label: "Biodata Lengkap" },
    { key: "keamanan", label: "Keamanan Akun" },
];

const inisial = (nama) =>
    nama
        .split(" ")
        .filter((k) => !/\.$|^(Ibu|Bpk)$/.test(k))
        .slice(0, 2)
        .map((k) => k[0])
        .join("")
        .toUpperCase();

function Kotak({ label, children }) {
    return (
        <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {label}
            </p>
            <p className="mt-1 break-words text-xs font-semibold text-slate-800">
                {children}
            </p>
        </div>
    );
}

export default function GuruProfil() {
    const akun = getGuruSession();
    const [tab, setTab] = useState("biodata");
    const { show, node } = useGuruToast();

    return (
        <GuruLayout title="Profil Saya" hideProfile>
            <div className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
                <Card className="p-6 text-center">
                    <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-emerald-50 text-4xl font-bold text-emerald-700 ring-4 ring-emerald-500">
                        {inisial(akun.nama)}
                    </div>
                    <h2 className="mt-4 text-sm font-bold text-slate-900">
                        {akun.nama}
                    </h2>
                    <p className="mt-2 inline-block rounded-full bg-emerald-50 px-4 py-1 text-xs font-semibold text-emerald-700">
                        Guru Pembimbing
                    </p>
                    <p className="mt-2 text-xs font-bold text-slate-400">
                        NIP: {akun.nip}
                    </p>
                </Card>

                <Card className="p-6">
                    <Tabs tabs={TABS} active={tab} onChange={setTab} />
                    <div className="pt-5">
                        {tab === "biodata" && (
                            <>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <Kotak label="Nama Lengkap">
                                        {akun.nama}
                                    </Kotak>
                                    <Kotak label="Bidang / Mapel">
                                        {akun.mapel}
                                    </Kotak>
                                    <Kotak label="Email">{akun.email}</Kotak>
                                    <Kotak label="No. WhatsApp">
                                        {akun.telp}
                                    </Kotak>
                                </div>
                                <p className="mt-4 text-xs font-semibold text-slate-400">
                                    Nama, NIP, dan bidang dikelola oleh sekolah.
                                    Hubungi admin jika ada yang perlu dikoreksi.
                                </p>
                            </>
                        )}
                        {tab === "keamanan" && (
                            <div className="max-w-sm">
                                <GantiPasswordForm
                                    onDone={() =>
                                        show("Password berhasil diganti.")
                                    }
                                />
                            </div>
                        )}
                    </div>
                </Card>
            </div>

            {node}
        </GuruLayout>
    );
}

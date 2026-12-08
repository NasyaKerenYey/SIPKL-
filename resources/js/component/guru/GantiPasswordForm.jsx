import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { changeGuruPassword } from "../../utils/guruAuth";
import { Button, Field, inputCls } from "./ui";

export default function GantiPasswordForm({
  onDone,
  submitLabel = "Simpan kata sandi baru",
}) {
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [show, setShow] = useState({ lama: false, baru: false, konfirmasi: false });
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (baru !== konfirmasi) return setError("Konfirmasi kata sandi tidak sama.");
    const r = await changeGuruPassword(lama, baru);
    if (!r.ok) return setError(r.error);
    setError("");
    setLama("");
    setBaru("");
    setKonfirmasi("");
    setShow({ lama: false, baru: false, konfirmasi: false });
    onDone?.();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Kata sandi lama">
        <div className="relative">
          <input
            type={show.lama ? "text" : "password"}
            className={`${inputCls} pr-10`}
            value={lama}
            onChange={(e) => setLama(e.target.value)}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => ({ ...s, lama: !s.lama }))}
            aria-label={show.lama ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-slate-400 hover:text-slate-700"
          >
            {show.lama ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Field>
      <Field
        label="Kata sandi baru"
        hint="Minimal 8 karakter dan berbeda dari kata sandi lama."
      >
        <div className="relative">
          <input
            type={show.baru ? "text" : "password"}
            className={`${inputCls} pr-10`}
            value={baru}
            onChange={(e) => setBaru(e.target.value)}
            autoComplete="new-password"
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => ({ ...s, baru: !s.baru }))}
            aria-label={show.baru ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-slate-400 hover:text-slate-700"
          >
            {show.baru ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Field>
      <Field label="Ulangi kata sandi baru">
        <div className="relative">
          <input
            type={show.konfirmasi ? "text" : "password"}
            className={`${inputCls} pr-10`}
            value={konfirmasi}
            onChange={(e) => setKonfirmasi(e.target.value)}
            autoComplete="new-password"
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => ({ ...s, konfirmasi: !s.konfirmasi }))}
            aria-label={show.konfirmasi ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-slate-400 hover:text-slate-700"
          >
            {show.konfirmasi ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Field>
      {error && (
        <p className="text-sm font-medium text-red-600" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full sm:w-auto">
        {submitLabel}
      </Button>
    </form>
  );
}

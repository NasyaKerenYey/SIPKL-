import { useState } from "react";
import { changeGuruPassword } from "../../utils/guruAuth";
import { Button, Field, inputCls } from "./ui";

export default function GantiPasswordForm({
  onDone,
  submitLabel = "Simpan password baru",
}) {
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (baru !== konfirmasi) return setError("Konfirmasi password tidak sama.");
    const r = await changeGuruPassword(lama, baru);
    if (!r.ok) return setError(r.error);
    setError("");
    setLama("");
    setBaru("");
    setKonfirmasi("");
    onDone?.();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Password lama">
        <input
          type="password"
          className={inputCls}
          value={lama}
          onChange={(e) => setLama(e.target.value)}
          autoComplete="current-password"
          required
        />
      </Field>
      <Field
        label="Password baru"
        hint="Minimal 8 karakter dan berbeda dari password lama."
      >
        <input
          type="password"
          className={inputCls}
          value={baru}
          onChange={(e) => setBaru(e.target.value)}
          autoComplete="new-password"
          required
        />
      </Field>
      <Field label="Ulangi password baru">
        <input
          type="password"
          className={inputCls}
          value={konfirmasi}
          onChange={(e) => setKonfirmasi(e.target.value)}
          autoComplete="new-password"
          required
        />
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

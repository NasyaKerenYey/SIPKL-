import { useNavigate } from '../../../utils/router';
import GantiPasswordForm from "../../guru/GantiPasswordForm";
import { Card } from "../../guru/ui";

// Halaman wajib ganti password untuk akun dengan kata sandi sementara.
export default function GuruGantiPassword() {
  const nav = useNavigate();
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <Card className="w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-slate-900">Ganti kata sandi</h1>
        <p className="mt-1 text-sm font-medium text-slate-500">
          Password Anda masih sementara. Buat kata sandi baru sebelum melanjutkan.
        </p>
        <div className="mt-6">
          <GantiPasswordForm
            onDone={() => nav("/guru/dashboard", { replace: true })}
          />
        </div>
      </Card>
    </div>
  );
}

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Undangan Aktivasi Akun SIPKL</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F6F5;font-family:'Segoe UI',Arial,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4F6F5;padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border-radius:16px;border:1px solid #E5E7EB;overflow:hidden;">
                    <tr>
                        <td style="background-color:#1B5E3A;padding:24px 28px;color:#FFFFFF;">
                            <div style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;opacity:0.85;font-weight:700;">SIPKL · Sistem Informasi PKL</div>
                            <h1 style="margin:6px 0 0;font-size:20px;font-weight:700;line-height:1.3;">Undangan Aktivasi Akun</h1>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:28px;">
                            <p style="margin:0 0 14px;font-size:14px;line-height:1.6;">Halo, <strong>{{ $user->name }}</strong>,</p>
                            <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#374151;">
                                Administrator Pokja PKL telah mendaftarkan email Anda sebagai <strong>{{ $roleLabel }}</strong>
                                @if($companyName)
                                    untuk mitra industri <strong>{{ $companyName }}</strong>
                                @endif
                                di sistem <strong>SIPKL</strong>.
                            </p>
                            <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#374151;">
                                Klik tombol di bawah ini untuk memverifikasi email, melengkapi profil Anda, dan membuat kata sandi akun secara mandiri:
                            </p>

                            <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                                <tr>
                                    <td style="border-radius:12px;background-color:#1B5E3A;">
                                        <a href="{{ $activationUrl }}" target="_blank" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:12px;">
                                            Aktivasi Akun &amp; Lengkapi Profil
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <div style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:14px 16px;margin-bottom:20px;">
                                <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#64748B;">Kode Aktivasi Cadangan</div>
                                <div style="margin-top:4px;font-family:monospace;font-size:18px;font-weight:700;letter-spacing:1.5px;color:#1B5E3A;">{{ $activationCode }}</div>
                                <div style="margin-top:6px;font-size:12px;color:#64748B;">Berlaku hingga <strong>{{ $expiresAtLabel }}</strong> (14 hari).</div>
                            </div>

                            <p style="margin:0 0 8px;font-size:12px;color:#6B7280;">
                                Jika tombol di atas tidak berfungsi, salin dan buka tautan berikut di browser Anda:
                            </p>
                            <p style="margin:0;font-size:12px;word-break:break-all;color:#1B5E3A;">
                                <a href="{{ $activationUrl }}" style="color:#1B5E3A;">{{ $activationUrl }}</a>
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="background-color:#F9FAFB;border-top:1px solid #E5E7EB;padding:16px 28px;font-size:11px;color:#6B7280;">
                            Email ini dikirim otomatis oleh sistem SIPKL. Abaikan email ini jika Anda merasa tidak terkait dengan program PKL sekolah.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>

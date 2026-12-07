<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Undangan Aktivasi Akun SIPKL</title>
</head>
<body style="font-family: sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #2563eb;">Undangan Aktivasi Akun SIPKL</h2>

    <p>Halo <strong>{{ $userName }}</strong>,</p>

    <p>Anda telah diundang untuk mengaktifkan akun SIPKL. Klik tautan di bawah ini untuk menyelesaikan aktivasi akun Anda:</p>

    <p style="margin: 24px 0;">
        <a href="{{ $activationUrl }}" style="display: inline-block; background-color: #2563eb; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
            Aktivasi Akun
        </a>
    </p>

    <p>Tautan ini akan kedaluwarsa dalam <strong>{{ $expiresInHours }} jam</strong>.</p>

    <p>Jika Anda tidak merasa diundang ke SIPKL, Anda dapat mengabaikan email ini.</p>

    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;">

    <p style="font-size: 12px; color: #6b7280;">
        Email ini dikirim secara otomatis. Mohon tidak membalas email ini.
    </p>
</body>
</html>

<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AccountActivationMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $roleLabel;

    public function __construct(
        public User $user,
        public string $activationUrl,
        public string $activationCode,
        public string $expiresAtLabel,
        public ?string $companyName = null
    ) {
        $this->roleLabel = match ($user->role) {
            'siswa' => 'Siswa PKL',
            'guru' => 'Guru Pembimbing',
            'mentor' => 'Mitra Industri / Pembimbing DUDI',
            'admin' => 'Administrator Pokja PKL',
            default => 'Pengguna SIPKL',
        };
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Undangan Aktivasi Akun {$this->roleLabel} — SIPKL",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.account-activation',
        );
    }
}

<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AccountActivationMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $roleLabel;

    public function __construct(
        public User $user,
        public string $loginUrl,
        public ?string $companyName = null,
        public string $defaultPassword = 'sipkl12345',
        public bool $isResend = false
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
        $sender = auth()->user();
        $subject = $this->isResend
            ? "Kirim Ulang Akses Akun {$this->roleLabel} — SIPKL"
            : "Undangan Akses Akun {$this->roleLabel} — SIPKL";

        return new Envelope(
            subject: $subject,
            replyTo: $sender ? [new Address($sender->email, $sender->name)] : [],
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.account-activation',
        );
    }
}
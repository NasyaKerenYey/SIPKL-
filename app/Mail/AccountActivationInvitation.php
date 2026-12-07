<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AccountActivationInvitation extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $userName,
        public string $activationUrl,
        public int $expiresInHours
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Undangan Aktivasi Akun SIPKL',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.activation-invitation',
        );
    }
}

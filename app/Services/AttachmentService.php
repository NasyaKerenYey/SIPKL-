<?php

namespace App\Services;

use App\Models\Attachment;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AttachmentService
{
    public function store(
        UploadedFile $file,
        int $uploaderId,
        ?string $ownableType = null,
        ?int $ownableId = null
    ): Attachment {
        $disk = config('filesystems.default', 'local');
        $extension = $file->guessExtension() ?: $file->extension() ?: 'bin';
        $safeExtension = preg_replace('/[^a-zA-Z0-9]/', '', $extension) ?: 'bin';
        $randomKey = Str::random(40) . '.' . strtolower($safeExtension);
        $path = 'attachments/' . date('Y/m/d') . '/' . $randomKey;

        Storage::disk($disk)->put($path, file_get_contents($file->getRealPath()));

        $hash = hash_file('sha256', $file->getRealPath());

        return Attachment::create([
            'disk' => $disk,
            'key' => $path,
            'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
            'size' => $file->getSize(),
            'hash' => $hash,
            'uploader_id' => $uploaderId,
            'ownable_type' => $ownableType,
            'ownable_id' => $ownableId,
        ]);
    }

    public function delete(Attachment $attachment): void
    {
        if (Storage::disk($attachment->disk)->exists($attachment->key)) {
            Storage::disk($attachment->disk)->delete($attachment->key);
        }
        $attachment->delete();
    }

    public function exists(Attachment $attachment): bool
    {
        return Storage::disk($attachment->disk)->exists($attachment->key);
    }

    public function streamResponse(Attachment $attachment)
    {
        $disk = Storage::disk($attachment->disk);
        $path = $disk->path($attachment->key);

        if (!$disk->exists($attachment->key)) {
            abort(404, 'File not found');
        }

        return response()->file($path, [
                'Content-Type' => $attachment->mime_type,
                'Content-Disposition' => 'inline; filename="' . basename($attachment->key) . '"',
                'Cache-Control' => 'private, no-store, max-age=0',
                'X-Content-Type-Options' => 'nosniff',
            ]);
    }
}

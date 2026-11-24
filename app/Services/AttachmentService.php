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
        $randomKey = Str::random(40) . '.' . $file->getClientOriginalExtension();
        $path = 'attachments/' . date('Y/m/d') . '/' . $randomKey;

        Storage::disk($disk)->put($path, file_get_contents($file->getRealPath()));

        $hash = hash_file('sha256', $file->getRealPath());

        return Attachment::create([
            'disk' => $disk,
            'key' => $path,
            'mime_type' => $file->getMimeType(),
            'size' => $file->getSize(),
            'hash' => $hash,
            'uploader_id' => $uploaderId,
            'ownable_type' => $ownableType,
            'ownable_id' => $ownableId,
        ]);
    }

    public function delete(Attachment $attachment): void
    {
        Storage::disk($attachment->disk)->delete($attachment->key);
        $attachment->delete();
    }

    public function download(Attachment $attachment)
    {
        return Storage::disk($attachment->disk)->download($attachment->key);
    }
}

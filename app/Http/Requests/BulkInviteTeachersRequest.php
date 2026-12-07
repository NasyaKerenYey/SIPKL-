<?php

namespace App\Http\Requests;

class BulkInviteTeachersRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'mimes:csv,txt', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'file.required' => 'File CSV wajib diunggah',
            'file.file' => 'Input harus berupa file yang valid',
            'file.mimes' => 'Format file harus CSV atau TXT',
            'file.max' => 'Ukuran file maksimal 2 MB',
        ];
    }
}

<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;

class StoreGuruRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'user_id' => ['required', 'exists:users,id', 'unique:gurus,user_id'],
            'nip' => ['nullable', 'string', 'max:20', 'unique:gurus,nip'],
            'nuptk' => ['nullable', 'string', 'max:20', 'unique:gurus,nuptk'],
            'sekolah_id' => ['required', 'exists:sekolahs,id'],
            'no_telp' => ['nullable', 'string', 'max:20'],
            'alamat' => ['nullable', 'string'],
            'bidang_keahlian' => ['nullable', 'string', 'max:255'],
        ];
    }
}

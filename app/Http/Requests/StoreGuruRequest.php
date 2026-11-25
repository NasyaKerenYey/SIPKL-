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
            'no_telp' => ['nullable', 'regex:/^(?:\\+62|62|0)8[0-9]{7,12}$/'],
            'alamat' => ['nullable', 'string'],
            'bidang_keahlian' => ['nullable', 'string', 'max:255'],
        ];
    }
}

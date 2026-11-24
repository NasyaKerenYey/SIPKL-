<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;

class StoreSiswaRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'user_id' => ['required', 'exists:users,id', 'unique:siswas,user_id'],
            'nis' => ['required', 'string', 'max:20', 'unique:siswas,nis'],
            'sekolah_id' => ['required', 'exists:sekolahs,id'],
            'jurusan' => ['required', 'string', 'max:255'],
            'no_telp' => ['nullable', 'string', 'max:20'],
            'alamat' => ['nullable', 'string'],
        ];
    }
}

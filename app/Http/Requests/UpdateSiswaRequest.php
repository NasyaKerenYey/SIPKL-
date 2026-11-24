<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

class UpdateSiswaRequest extends BaseFormRequest
{
    public function rules(): array
    {
        $siswaId = $this->route('siswa');
        
        return [
            'nis' => ['sometimes', 'string', 'max:20', Rule::unique('siswas')->ignore($siswaId)],
            'sekolah_id' => ['sometimes', 'exists:sekolahs,id'],
            'jurusan' => ['sometimes', 'string', 'max:255'],
            'no_telp' => ['nullable', 'string', 'max:20'],
            'alamat' => ['nullable', 'string'],
        ];
    }
}

<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class UpdateSiswaRequest extends BaseFormRequest
{
    public function rules(): array
    {
        $siswaId = $this->route('siswa');

        return [
            'nisn' => ['sometimes', 'digits:10', Rule::unique('siswas', 'nisn')->ignore($siswaId)],
            'sekolah_id' => ['sometimes', 'exists:sekolahs,id'],
            'kelas' => ['sometimes', 'string', 'max:100'],
            'jurusan' => ['nullable', 'string', 'max:255'],
            'no_telp' => ['nullable', 'regex:/^(?:\\+62|62|0)8[0-9]{7,12}$/'],
            'alamat' => ['nullable', 'string'],
        ];
    }
}

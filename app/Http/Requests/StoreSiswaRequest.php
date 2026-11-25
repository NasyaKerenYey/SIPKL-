<?php

namespace App\Http\Requests;

class StoreSiswaRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'user_id' => ['required', 'exists:users,id', 'unique:siswas,user_id'],
            'nisn' => ['required', 'digits:10', 'unique:siswas,nisn'],
            'sekolah_id' => ['required', 'exists:sekolahs,id'],
            'kelas' => ['required', 'string', 'max:100'],
            'jurusan' => ['nullable', 'string', 'max:255'],
            'no_telp' => ['nullable', 'regex:/^(?:\\+62|62|0)8[0-9]{7,12}$/'],
            'alamat' => ['nullable', 'string'],
        ];
    }
}

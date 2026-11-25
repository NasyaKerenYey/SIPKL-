<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class StoreUserRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'role' => ['required', Rule::in(['siswa', 'guru', 'mentor'])],
            'is_active' => ['sometimes', 'boolean'],

            'nisn' => ['required_if:role,siswa', 'nullable', 'digits:10', 'unique:siswas,nisn'],
            'kelas' => ['required_if:role,siswa', 'nullable', 'string', 'max:100'],
            'sekolah_id' => ['required_if:role,siswa,guru', 'nullable', 'exists:sekolahs,id'],
            'jurusan' => ['nullable', 'string', 'max:255'],
            'nip' => ['nullable', 'string', 'max:20', 'unique:gurus,nip'],
            'nuptk' => ['nullable', 'string', 'max:20', 'unique:gurus,nuptk'],
            'bidang_keahlian' => ['nullable', 'string', 'max:255'],
            'perusahaan_id' => ['required_if:role,mentor', 'nullable', 'exists:perusahaans,id'],
            'nomor_surat_balasan' => ['required_if:role,mentor', 'nullable', 'string', 'max:100'],
            'jabatan' => ['nullable', 'string', 'max:255'],
            'no_telp' => ['nullable', 'regex:/^(?:\\+62|62|0)8[0-9]{7,12}$/'],
            'alamat' => ['nullable', 'string'],
        ];
    }
}

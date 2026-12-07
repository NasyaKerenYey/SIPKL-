<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class StoreUserRequest extends BaseFormRequest
{
    protected function prepareForValidation(): void
    {
        $merged = [];

        if ($this->has('email') && is_string($this->input('email'))) {
            $merged['email'] = strtolower(trim($this->input('email')));
        }

        if ($this->has('name') && is_string($this->input('name'))) {
            $merged['name'] = preg_replace('/\s+/', ' ', trim($this->input('name')));
        }

        if ($this->has('no_telp') && is_string($this->input('no_telp'))) {
            $cleanedPhone = preg_replace('/[\s\-\x{2010}-\x{2015}\(\)\.]+/u', '', trim($this->input('no_telp')));
            $merged['no_telp'] = $cleanedPhone !== '' ? $cleanedPhone : null;
        }

        if (!empty($merged)) {
            $this->merge($merged);
        }
    }

    public function rules(): array
    {
        $role = $this->input('role');

        return [
            'name' => ['required', 'string', 'max:100', 'regex:/^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/u'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'role' => ['required', Rule::in(['siswa', 'guru', 'mentor', 'admin'])],
            'is_active' => ['sometimes', 'boolean'],
            'no_telp' => ['nullable', 'string', 'max:20', 'regex:/^(\+62|62|0)8[1-9][0-9]{6,11}$/'],
            'alamat' => ['nullable', 'string', 'max:500'],
            'nisn' => [
                Rule::requiredIf($role === 'siswa'),
                'nullable',
                'digits:10',
                'unique:siswas,nisn',
                'unique:siswas,nis',
            ],
            'kelas' => [
                Rule::requiredIf($role === 'siswa'),
                'nullable',
                'string',
                'max:50',
            ],
            'jurusan' => ['nullable', 'string', 'max:100'],
            'nip' => ['nullable', 'digits:18', 'unique:gurus,nip'],
            'nuptk' => ['nullable', 'string', 'max:20', 'unique:gurus,nuptk'],
            'bidang_keahlian' => ['nullable', 'string', 'max:100'],
            'perusahaan_id' => [
                Rule::requiredIf($role === 'mentor'),
                'nullable',
                'integer',
                'exists:perusahaans,id',
            ],
            'nomor_surat_balasan' => [
                Rule::requiredIf($role === 'mentor'),
                'nullable',
                'string',
                'max:100',
            ],
            'jabatan' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama lengkap wajib diisi.',
            'name.regex' => 'Nama lengkap hanya boleh berisi huruf dan spasi (tanpa angka atau simbol).',
            'name.max' => 'Nama lengkap maksimal 100 karakter.',
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Alamat email ini sudah terdaftar di sistem.',
            'no_telp.regex' => 'Hanya nomor HP Indonesia yang diperbolehkan (awalan 08 atau +62, 10–14 digit).',
            'no_telp.max' => 'Nomor HP maksimal 20 karakter.',
            'nisn.required' => 'NISN wajib diisi untuk akun siswa.',
            'nisn.digits' => 'NISN wajib terdiri dari tepat 10 digit angka.',
            'nisn.unique' => 'NISN ini sudah terdaftar pada siswa lain.',
            'kelas.required' => 'Kelas wajib diisi untuk akun siswa.',
            'nip.digits' => 'NIP wajib terdiri dari tepat 18 digit angka.',
            'nip.unique' => 'NIP ini sudah terdaftar pada guru lain.',
            'nuptk.unique' => 'NUPTK ini sudah terdaftar pada guru lain.',
            'perusahaan_id.required' => 'Perusahaan wajib dipilih untuk mentor.',
            'nomor_surat_balasan.required' => 'Nomor surat balasan wajib diisi.',
        ];
    }
}

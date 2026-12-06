<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class UpdateUserRequest extends BaseFormRequest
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
        $user = $this->route('user');
        $userId = is_object($user) ? $user->id : $user;
        $siswaId = is_object($user) ? $user->siswa?->id : null;
        $guruId = is_object($user) ? $user->guru?->id : null;

        return [
            'name' => ['sometimes', 'string', 'max:100', 'regex:/^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/u'],
            'email' => ['sometimes', 'email', 'max:255', Rule::unique('users', 'email')->ignore($userId)],
            'role' => ['prohibited'],
            'password' => ['prohibited'],
            'is_active' => ['sometimes', 'boolean'],
            'no_telp' => ['nullable', 'string', 'max:20', 'regex:/^(\+62|62|0)8[1-9][0-9]{6,11}$/'],
            'alamat' => ['nullable', 'string', 'max:500'],
            'nisn' => [
                'sometimes',
                'digits:10',
                Rule::unique('siswas', 'nisn')->ignore($siswaId),
                Rule::unique('siswas', 'nis')->ignore($siswaId),
            ],
            'kelas' => ['sometimes', 'string', 'max:50'],
            'jurusan' => ['nullable', 'string', 'max:100'],
            'nip' => ['nullable', 'digits:18', Rule::unique('gurus', 'nip')->ignore($guruId)],
            'nuptk' => ['nullable', 'string', 'max:20', Rule::unique('gurus', 'nuptk')->ignore($guruId)],
            'bidang_keahlian' => ['nullable', 'string', 'max:100'],
            'perusahaan_id' => ['sometimes', 'integer', 'exists:perusahaans,id'],
            'nomor_surat_balasan' => ['sometimes', 'string', 'max:100'],
            'jabatan' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.regex' => 'Nama lengkap hanya boleh berisi huruf dan spasi (tanpa angka atau simbol).',
            'name.max' => 'Nama lengkap maksimal 100 karakter.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Alamat email ini sudah digunakan akun lain.',
            'no_telp.regex' => 'Hanya nomor HP Indonesia yang diperbolehkan (awalan 08 atau +62, 10–14 digit).',
            'no_telp.max' => 'Nomor HP maksimal 20 karakter.',
            'nisn.digits' => 'NISN wajib terdiri dari tepat 10 digit angka.',
            'nisn.unique' => 'NISN ini sudah terdaftar pada siswa lain.',
            'nip.digits' => 'NIP wajib terdiri dari tepat 18 digit angka.',
            'nip.unique' => 'NIP ini sudah terdaftar pada guru lain.',
            'nuptk.unique' => 'NUPTK ini sudah terdaftar pada guru lain.',
        ];
    }
}

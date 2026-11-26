<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

use Illuminate\ValidationRule;

class StoreUserRequest extends BaseFormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('email') && is_string($this->input('email'))) {
            $this->merge([
                'email' => strtolower(trim($this->input('email'))),
            ]);
        }
    }

    public function rules(): array
    {
        $role = $this->input('role');

        $emailRules = ['required', 'email', 'max:255', 'unique:users,email'];
        if ($role === 'siswa') {
            $emailRules[] = 'regex:/^[a-zA-Z0-9._%+-]+@smk\.belajar\.id$/i';
        }

        return [
            'name' => ['required', 'string', 'max:100'],
            'email' => $emailRules,
            'role' => ['required', Rule::in(['siswa', 'guru', 'mentor'])],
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
            'nip' => ['nullable', 'string', 'max:20', 'unique:gurus,nip'],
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
            'email.regex' => 'Email siswa wajib menggunakan akun belajar.id (@smk.belajar.id).',
        ];
    }
}

<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class StoreUserRequest extends BaseFormRequest
{
    public function rules(): array
    {
        $isGuru = $this->input('role') === 'guru';

        return [
            'name' => ['required_unless:role,guru', 'nullable', 'string', 'max:100'],
            'email' => [
                'required',
                'email',
                Rule::when(! $isGuru, ['unique:users,email']),
            ],
            'role' => ['required', Rule::in(['siswa', 'guru', 'mentor'])],
            'sekolah_id' => ['required_if:role,siswa', 'nullable', 'exists:sekolahs,id'],
            'nuptk' => ['required_if:role,guru', 'nullable', 'string', 'max:20'],
            'no_telp' => ['nullable', 'regex:/^(?:\\+62|62|0)8[0-9]{7,12}$/'],
        ];
    }

    public function messages(): array
    {
        return [
            'nuptk.exists' => 'NUPTK tidak ditemukan atau belum terdaftar dalam sistem',
            'sekolah_id.required_if' => 'Sekolah wajib dipilih untuk siswa',
        ];
    }
}

<?php

namespace App\Http\Requests;

class ActivatePasswordRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],

            'role' => ['prohibited'],
            'email' => ['prohibited'],
            'sekolah_id' => ['prohibited'],
            'nuptk' => ['prohibited'],
            'user_id' => ['prohibited'],
            'is_active' => ['prohibited'],
        ];
    }

    public function messages(): array
    {
        return [
            'token.required' => 'Token aktivasi wajib diisi',
            'token.string' => 'Token aktivasi tidak valid',
            'password.required' => 'Password wajib diisi',
            'password.min' => 'Password minimal 8 karakter',
            'password.confirmed' => 'Konfirmasi password tidak cocok',
            'role.prohibited' => 'Role tidak dapat diubah saat aktivasi',
            'email.prohibited' => 'Email tidak dapat diubah saat aktivasi',
            'sekolah_id.prohibited' => 'Sekolah tidak dapat diubah saat aktivasi',
            'nuptk.prohibited' => 'NUPTK tidak dapat diubah saat aktivasi',
            'user_id.prohibited' => 'User tidak dapat diubah saat aktivasi',
            'is_active.prohibited' => 'Status aktif tidak dapat diatur langsung',
        ];
    }
}

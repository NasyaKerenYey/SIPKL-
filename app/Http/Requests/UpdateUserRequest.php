<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class UpdateUserRequest extends BaseFormRequest
{
    public function rules(): array
    {
        $user = $this->route('user');
        $userId = is_object($user) ? $user->id : $user;
        $siswaId = is_object($user) ? $user->siswa?->id : null;
        $guruId = is_object($user) ? $user->guru?->id : null;

        return [
            'name' => ['sometimes', 'string', 'max:100'],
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
            'nip' => ['nullable', 'string', 'max:20', Rule::unique('gurus', 'nip')->ignore($guruId)],
            'nuptk' => ['nullable', 'string', 'max:20', Rule::unique('gurus', 'nuptk')->ignore($guruId)],
            'bidang_keahlian' => ['nullable', 'string', 'max:100'],
            'perusahaan_id' => ['sometimes', 'integer', 'exists:perusahaans,id'],
            'nomor_surat_balasan' => ['sometimes', 'string', 'max:100'],
            'jabatan' => ['nullable', 'string', 'max:100'],
        ];
    }
}

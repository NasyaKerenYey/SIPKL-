<?php

namespace App\Http\Requests;

class CorrectAttendanceRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'check_in_at' => ['nullable', 'date'],
            'check_out_at' => ['nullable', 'date'],
            'check_in_status' => ['nullable', 'in:on_time,late'],
            'checkout_status' => ['nullable', 'in:on_time,late_attend,pending,missed'],
            'daily_status' => ['nullable', 'in:present,leave,absent,holiday'],
            'reason' => ['required', 'string', 'max:500'],
        ];
    }
}

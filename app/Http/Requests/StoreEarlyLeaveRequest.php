<?php

namespace App\Http\Requests;

class StoreEarlyLeaveRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'requested_time' => ['required', 'date_format:H:i'],
            'reason' => ['required', 'string', 'min:5', 'max:1000'],
        ];
    }
}

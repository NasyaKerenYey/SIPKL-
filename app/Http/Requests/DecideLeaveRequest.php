<?php

namespace App\Http\Requests;

class DecideLeaveRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'decision' => ['required', 'in:approved,rejected'],
            'decision_reason' => ['required', 'string', 'min:3', 'max:500'],
        ];
    }
}

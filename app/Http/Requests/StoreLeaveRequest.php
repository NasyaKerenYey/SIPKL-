<?php

namespace App\Http\Requests;

use Carbon\Carbon;
use Illuminate\Validation\Validator;

class StoreLeaveRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'local_date' => ['required_without:start_date', 'nullable', 'date'],
            'start_date' => ['required_without:local_date', 'nullable', 'date'],
            'end_date' => ['required_with:start_date', 'nullable', 'date', 'after_or_equal:start_date'],
            'category' => ['required', 'in:sick,permission,school_dispensation'],
            'reason' => ['required', 'string', 'min:5', 'max:1000'],
            'evidence' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                if ($this->filled('local_date') && ($this->filled('start_date') || $this->filled('end_date'))) {
                    $validator->errors()->add('local_date', 'Provide either local_date or start_date/end_date, not both.');
                    return;
                }

                if ($this->filled('start_date') && $this->filled('end_date')) {
                    $start = Carbon::parse($this->input('start_date'))->startOfDay();
                    $end = Carbon::parse($this->input('end_date'))->startOfDay();

                    if ($start->diffInDays($end) > 30) {
                        $validator->errors()->add('end_date', 'Leave date range cannot exceed 31 days per submission.');
                    }
                }
            },
        ];
    }
}

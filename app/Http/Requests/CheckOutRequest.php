<?php

namespace App\Http\Requests;

class CheckOutRequest extends BaseFormRequest
{
    public function rules(): array
    {
        return [
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'photo' => ['required', 'image', 'max:5120'], // 5MB max
        ];
    }
}

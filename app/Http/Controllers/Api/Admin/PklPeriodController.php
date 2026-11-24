<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Models\PklPeriod;
use Illuminate\Http\Request;

class PklPeriodController extends BaseController
{
    public function index(Request $request)
    {
        $periods = PklPeriod::where('sekolah_id', $this->userSchoolId())->paginate(15);

        return $this->paginateResponse($periods, [
            'current_page' => $periods->currentPage(),
            'last_page' => $periods->lastPage(),
            'per_page' => $periods->perPage(),
            'total' => $periods->total(),
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'status' => ['required', 'in:active,inactive'],
        ]);

        $period = PklPeriod::create([
            'sekolah_id' => $this->userSchoolId(),
            'name' => $request->name,
            'start_date' => $request->start_date,
            'end_date' => $request->end_date,
            'status' => $request->status,
        ]);

        return $this->successResponse($period, 'Periode PKL berhasil dibuat', 201);
    }

    public function show(PklPeriod $period)
    {
        return $this->successResponse($period);
    }

    public function update(Request $request, PklPeriod $period)
    {
        $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'start_date' => ['sometimes', 'date'],
            'end_date' => ['sometimes', 'date', 'after:start_date'],
            'status' => ['sometimes', 'in:active,inactive'],
        ]);

        $period->update($request->only(['name', 'start_date', 'end_date', 'status']));

        return $this->successResponse($period, 'Periode PKL berhasil diperbarui');
    }

    public function destroy(PklPeriod $period)
    {
        $period->delete();

        return $this->successResponse(null, 'Periode PKL berhasil dihapus');
    }
}

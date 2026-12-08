<?php

namespace App\Http\Controllers\Api\Admin;

use Illuminate\Http\Request;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreCompanyHolidayRequest;
use App\Http\Requests\StoreCompanyScheduleRequest;
use App\Http\Resources\CompanyHolidayResource;
use App\Http\Resources\CompanyWorkScheduleResource;
use App\Models\CompanyHoliday;
use App\Models\CompanyWorkSchedule;
use App\Models\Perusahaan;
use App\Services\ScheduleService;

class ScheduleController extends BaseController
{
    public function __construct(private ScheduleService $scheduleService)
    {
    }

    public function index(Perusahaan $company)
    {
        $schedules = CompanyWorkSchedule::where('perusahaan_id', $company->id)
            ->with(['scheduleDays', 'holidays'])
            ->orderByDesc('effective_from')
            ->get();

        return $this->successResponse(CompanyWorkScheduleResource::collection($schedules));
    }

    public function store(StoreCompanyScheduleRequest $request, Perusahaan $company)
    {
        $schedule = $this->scheduleService->createSchedule($company, $request->validated());

        return $this->successResponse(
            new CompanyWorkScheduleResource($schedule),
            'Jadwal kerja perusahaan berhasil dibuat',
            201
        );
    }

    public function update(\Illuminate\Http\Request $request, Perusahaan $company, CompanyWorkSchedule $schedule)
    {
        if ($schedule->perusahaan_id !== $company->id) {
            return $this->errorResponse('Jadwal kerja tersebut bukan milik perusahaan ini.', 404);
        }

        $validated = $request->validate([
            'effective_from' => ['sometimes', 'date'],
            'effective_to' => ['nullable', 'date'],
            'mode' => ['sometimes', 'in:wfo,wfh,hybrid'],
            'timezone' => ['sometimes', 'string', 'timezone:all'],
            'grace_minutes' => ['sometimes', 'integer', 'min:0', 'max:180'],
            'radius' => ['nullable', 'integer', 'min:10', 'max:10000'],
            'days' => ['sometimes', 'array', 'min:1', 'max:7'],
            'days.*.day_of_week' => ['required_with:days', 'integer', 'between:0,6', 'distinct'],
            'days.*.is_workday' => ['required_with:days', 'boolean'],
            'days.*.start_time' => ['nullable', 'date_format:H:i'],
            'days.*.end_time' => ['nullable', 'date_format:H:i'],
        ]);

        $updated = $this->scheduleService->updateSchedule($schedule, $validated);

        return $this->successResponse(
            new CompanyWorkScheduleResource($updated),
            'Jadwal kerja perusahaan berhasil diperbarui'
        );
    }

    public function storeHoliday(StoreCompanyHolidayRequest $request, Perusahaan $company)
    {
        if ($request->filled('perusahaan_schedule_id')) {
            $targetSchedule = CompanyWorkSchedule::findOrFail($request->perusahaan_schedule_id);
            if ($targetSchedule->perusahaan_id !== $company->id) {
                return $this->errorResponse('Jadwal kerja tersebut bukan milik perusahaan ini.', 422);
            }
        }

        $holiday = $this->scheduleService->createHoliday($company, $request->validated());

        return $this->successResponse(
            new CompanyHolidayResource($holiday),
            'Hari libur perusahaan berhasil ditambahkan',
            201
        );
    }

    public function destroyHoliday(Perusahaan $company, CompanyHoliday $holiday)
    {
        $holiday->loadMissing('schedule');
        if ($holiday->schedule->perusahaan_id !== $company->id) {
            return $this->errorResponse('Data hari libur perusahaan tidak ditemukan.', 404);
        }

        $this->scheduleService->deleteHoliday($holiday);

        return $this->successResponse(null, 'Hari libur perusahaan berhasil dihapus');
    }
}

<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreCompanyHolidayRequest;
use App\Http\Requests\StoreCompanyScheduleRequest;
use App\Http\Resources\CompanyHolidayResource;
use App\Http\Resources\CompanyWorkScheduleResource;
use App\Models\CompanyHoliday;
use App\Models\CompanyWorkSchedule;
use App\Models\Perusahaan;
use App\Services\AuditService;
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

        AuditService::log(
            $request->user()->id,
            'admin.schedule.created',
            CompanyWorkSchedule::class,
            $schedule->id,
            null,
            null,
            null,
            $request
        );

        return $this->successResponse(
            new CompanyWorkScheduleResource($schedule),
            'Jadwal kerja perusahaan berhasil dibuat',
            201
        );
    }

    public function storeHoliday(StoreCompanyHolidayRequest $request, Perusahaan $company)
    {
        if ($request->filled('perusahaan_schedule_id')) {
            $targetSchedule = CompanyWorkSchedule::findOrFail($request->perusahaan_schedule_id);
            if ($targetSchedule->perusahaan_id !== $company->id) {
                return $this->errorResponse('Schedule does not belong to this company.', 422);
            }
        }

        $holiday = $this->scheduleService->createHoliday($company, $request->validated());

        AuditService::log(
            $request->user()->id,
            'admin.holiday.created',
            CompanyHoliday::class,
            $holiday->id,
            null,
            null,
            null,
            $request
        );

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
            return $this->errorResponse('Holiday not found for this company.', 404);
        }

        $before = $holiday->toArray();

        $this->scheduleService->deleteHoliday($holiday);

        AuditService::log(
            $request->user()->id,
            'admin.holiday.deleted',
            CompanyHoliday::class,
            $holiday->id,
            null,
            $before,
            [],
            $request
        );

        return $this->successResponse(null, 'Hari libur perusahaan berhasil dihapus');
    }
}

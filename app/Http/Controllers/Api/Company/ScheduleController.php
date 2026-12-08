<?php

namespace App\Http\Controllers\Api\Company;

use App\Http\Controllers\Api\BaseController;
use App\Http\Requests\StoreCompanyHolidayRequest;
use App\Http\Requests\StoreCompanyScheduleRequest;
use App\Http\Requests\UpdateCompanyScheduleRequest;
use App\Http\Resources\CompanyHolidayResource;
use App\Http\Resources\CompanyWorkScheduleResource;
use App\Models\CompanyHoliday;
use App\Models\CompanyWorkSchedule;
use App\Services\AuditService;
use App\Services\ScheduleService;
use Carbon\Carbon;
use Illuminate\Http\Request;

class ScheduleController extends BaseController
{
    public function __construct(private ScheduleService $scheduleService)
    {
    }

    public function index(Request $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $schedules = CompanyWorkSchedule::where('perusahaan_id', $perusahaan->id)
            ->with(['scheduleDays', 'holidays'])
            ->orderByDesc('effective_from')
            ->get();

        $activeSchedule = $this->scheduleService->resolveEffectiveSchedule(
            $perusahaan->id,
            Carbon::now()->format('Y-m-d')
        );

        return response()->json([
            'data' => [
                'active_schedule' => $activeSchedule ? new CompanyWorkScheduleResource($activeSchedule) : null,
                'schedules' => CompanyWorkScheduleResource::collection($schedules),
            ],
        ]);
    }

    public function store(StoreCompanyScheduleRequest $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $schedule = $this->scheduleService->createSchedule($perusahaan, $request->validated());

        AuditService::log(
            $request->user()->id,
            'company.schedule.created',
            CompanyWorkSchedule::class,
            $schedule->id,
            null,
            null,
            null,
            $request
        );

        return response()->json([
            'message' => 'Jadwal kerja perusahaan berhasil dibuat.',
            'data' => new CompanyWorkScheduleResource($schedule),
        ], 201);
    }

    public function update(UpdateCompanyScheduleRequest $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $schedule = $request->filled('schedule_id')
            ? CompanyWorkSchedule::findOrFail($request->schedule_id)
            : $this->scheduleService->resolveEffectiveSchedule(
                $perusahaan->id,
                Carbon::now()->format('Y-m-d')
            ) ?? CompanyWorkSchedule::where('perusahaan_id', $perusahaan->id)
                ->orderByDesc('effective_from')
                ->first();

        if (! $schedule) {
            return response()->json(['message' => 'Jadwal kerja perusahaan belum diatur.'], 404);
        }

        if ((int) $schedule->perusahaan_id !== (int) $perusahaan->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $before = $schedule->toArray();
        $updated = $this->scheduleService->updateSchedule($schedule, $request->validated());
        $after = $updated->fresh()->toArray();

        AuditService::log(
            $request->user()->id,
            'company.schedule.updated',
            CompanyWorkSchedule::class,
            $schedule->id,
            null,
            $before,
            $after,
            $request
        );

        return response()->json([
            'message' => 'Jadwal kerja perusahaan berhasil diperbarui.',
            'data' => new CompanyWorkScheduleResource($updated),
        ]);
    }

    public function indexHolidays(Request $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $holidays = CompanyHoliday::whereHas('schedule', fn ($q) => $q->where('perusahaan_id', $perusahaan->id))
            ->orderByDesc('date')
            ->paginate(30);

        return CompanyHolidayResource::collection($holidays);
    }

    public function storeHoliday(StoreCompanyHolidayRequest $request)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        if ($request->filled('perusahaan_schedule_id')) {
            $targetSchedule = CompanyWorkSchedule::findOrFail($request->perusahaan_schedule_id);
            if ((int) $targetSchedule->perusahaan_id !== (int) $perusahaan->id) {
                return response()->json(['message' => 'Forbidden'], 403);
            }
        }

        $holiday = $this->scheduleService->createHoliday($perusahaan, $request->validated());

        AuditService::log(
            $request->user()->id,
            'company.holiday.created',
            CompanyHoliday::class,
            $holiday->id,
            null,
            null,
            null,
            $request
        );

        return response()->json([
            'message' => 'Hari libur perusahaan berhasil ditambahkan.',
            'data' => new CompanyHolidayResource($holiday),
        ], 201);
    }

    public function destroyHoliday(Request $request, CompanyHoliday $holiday)
    {
        $perusahaan = ($request->user()->perusahaan ?? $request->user()->mentor?->perusahaan);

        if (! $perusahaan) {
            return response()->json(['message' => 'Profil perusahaan tidak ditemukan.'], 404);
        }

        $holiday->loadMissing('schedule');
        if ((int) $holiday->schedule->perusahaan_id !== (int) $perusahaan->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $before = $holiday->toArray();
        $this->scheduleService->deleteHoliday($holiday);

        AuditService::log(
            $request->user()->id,
            'company.holiday.deleted',
            CompanyHoliday::class,
            $holiday->id,
            null,
            $before,
            [],
            $request
        );

        return response()->json([
            'message' => 'Hari libur perusahaan berhasil dihapus.',
        ]);
    }
}
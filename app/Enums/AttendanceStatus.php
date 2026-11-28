<?php

namespace App\Enums;

/**
 * Separate status dimensions for attendance as recommended by the architecture plan.
 *
 * CheckInStatus: on_time | late
 * CheckoutStatus: on_time | late_attend | pending | missed
 * ReviewStatus: pending | within_radius | outside_radius | reviewed
 * DailyStatus: present | absent | leave | holiday | pending_leave
 */
enum AttendanceStatus: string
{
    // Check-in arrival status
    case CheckInOnTime = 'check_in_on_time';
    case CheckInLate = 'late';

    // Checkout status
    case CheckoutOnTime = 'check_out_on_time';
    case CheckoutLateAttend = 'late_attend';
    case CheckoutPending = 'pending';
    case CheckoutMissed = 'missed';

    // Daily resolution
    case DailyPresent = 'present';
    case DailyAbsent = 'absent';
    case DailyLeave = 'leave';
    case DailyHoliday = 'holiday';
    case DailyPendingLeave = 'pending_leave';
}

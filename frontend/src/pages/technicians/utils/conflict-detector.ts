import {
  Appointment,
  ScheduleConflict,
  Technician,
} from '../types/dispatch.types';

export function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function formatMinutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Checks all possible conflicts when assigning an appointment to a technician.
 */
export function checkScheduleConflict(
  technician: Technician,
  appointment: Appointment,
  allAppointments: Appointment[],
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];

  // 1. Kiểm tra trạng thái nghỉ phép
  if (technician.status === 'ON_LEAVE') {
    conflicts.push({
      type: 'ON_LEAVE',
      severity: 'ERROR',
      message: 'Kỹ thuật viên đang trong trạng thái nghỉ phép',
      details: `${technician.name} hiện không thể nhận lịch hẹn trong ngày.`,
    });
    return conflicts;
  }

  // 2. Kiểm tra ngoài ca làm việc
  if (technician.shift) {
    const shiftStart = parseTimeToMinutes(technician.shift.startTime);
    const shiftEnd = parseTimeToMinutes(technician.shift.endTime);
    const apptStart = parseTimeToMinutes(appointment.timeSlot.start);
    const apptEnd = parseTimeToMinutes(appointment.timeSlot.end);

    if (apptStart < shiftStart || apptEnd > shiftEnd) {
      conflicts.push({
        type: 'OUTSIDE_SHIFT',
        severity: 'WARNING',
        message: 'Khung giờ ngoài ca làm việc đã đăng ký',
        details: `Ca làm việc: ${technician.shift.startTime} - ${technician.shift.endTime}. Giờ hẹn: ${appointment.timeSlot.start} - ${appointment.timeSlot.end}.`,
      });
    }
  }

  // 3. Kiểm tra quá tải tối đa (Capacity)
  const currentCount = technician.assignedJobsCount ?? 0;
  const maxCap = technician.maxDailyCapacity ?? 4;
  if (currentCount >= maxCap) {
    conflicts.push({
      type: 'CAPACITY_EXCEEDED',
      severity: 'WARNING',
      message: `KTV đã nhận tối đa công suất ngày (${currentCount}/${maxCap} đơn)`,
      details: 'Gán thêm có thể gây quá tải hoặc chậm trễ tiến độ hoàn thành.',
    });
  }

  // Lọc các lịch hẹn cùng ngày của KTV này (bỏ qua chính lịch hẹn đang xét nếu là reassign)
  const technicianAppointments = allAppointments.filter(
    (a) =>
      a.id !== appointment.id &&
      a.assignedTechnicianId === technician.id &&
      a.appointmentDate === appointment.appointmentDate &&
      a.status !== 'CANCELLED',
  );

  const targetStart = parseTimeToMinutes(appointment.timeSlot.start);
  const targetEnd = parseTimeToMinutes(appointment.timeSlot.end);

  // 4. Kiểm tra trùng giờ (Time Overlap)
  for (const existing of technicianAppointments) {
    const exStart = parseTimeToMinutes(existing.timeSlot.start);
    const exEnd = parseTimeToMinutes(existing.timeSlot.end);

    // Điều kiện trùng lặp: targetStart < exEnd && targetEnd > exStart
    if (targetStart < exEnd && targetEnd > exStart) {
      conflicts.push({
        type: 'TIME_OVERLAP',
        severity: 'ERROR',
        message: `Trùng khung giờ với đơn ${existing.requestCode}`,
        details: `Đơn ${existing.requestCode} (${existing.timeSlot.start} - ${existing.timeSlot.end}) tại ${existing.customer.district}.`,
        conflictingAppointmentId: existing.id,
        conflictingAppointmentCode: existing.requestCode,
      });
    }
  }

  // 5. Kiểm tra thời gian di chuyển (Travel buffer < 30 phút giữa 2 quận khác nhau)
  for (const existing of technicianAppointments) {
    const exStart = parseTimeToMinutes(existing.timeSlot.start);
    const exEnd = parseTimeToMinutes(existing.timeSlot.end);

    const isDifferentDistrict =
      existing.customer.district &&
      appointment.customer.district &&
      existing.customer.district.trim().toLowerCase() !==
        appointment.customer.district.trim().toLowerCase();

    if (isDifferentDistrict) {
      // Khoảng cách giữa 2 lịch hẹn liền kề
      const gapAfterExisting = targetStart - exEnd;
      const gapBeforeExisting = exStart - targetEnd;

      if (
        (gapAfterExisting >= 0 && gapAfterExisting < 30) ||
        (gapBeforeExisting >= 0 && gapBeforeExisting < 30)
      ) {
        conflicts.push({
          type: 'TRAVEL_BUFFER',
          severity: 'WARNING',
          message: `Thời gian di chuyển gấp gáp với đơn ${existing.requestCode}`,
          details: `Khoảng cách giữa ${existing.customer.district} và ${appointment.customer.district} dưới 30 phút di chuyển.`,
          conflictingAppointmentId: existing.id,
          conflictingAppointmentCode: existing.requestCode,
        });
      }
    }
  }

  return conflicts;
}


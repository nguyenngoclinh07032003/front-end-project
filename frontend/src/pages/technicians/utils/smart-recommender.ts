import {
  Appointment,
  ScheduleConflict,
  Technician,
} from '../types/dispatch.types';
import { checkScheduleConflict } from './conflict-detector';
import { isSpecialtyMatchingCategory } from '@/pages/users/utils/specialty-category-mapper';

export interface RecommendedTechnician {
  technician: Technician;
  score: number;
  isBestMatch: boolean;
  matchReasons: string[];
  conflicts: ScheduleConflict[];
  hasErrorConflict: boolean;
}

export function rankTechniciansForAppointment(
  technicians: Technician[],
  appointment: Appointment,
  allAppointments: Appointment[],
): RecommendedTechnician[] {
  const ranked = technicians.map((tech) => {
    let score = 0;
    const matchReasons: string[] = [];

    // 1. Kiểm tra xung đột
    const conflicts = checkScheduleConflict(tech, appointment, allAppointments);
    const hasErrorConflict = conflicts.some((c) => c.severity === 'ERROR');
    const warningCount = conflicts.filter((c) => c.severity === 'WARNING').length;

    if (hasErrorConflict) {
      score -= 500; // Trừ điểm nặng nếu trùng lịch hoặc nghỉ phép
    } else {
      score -= warningCount * 25;
    }

    // 2. Độ phù hợp chuyên môn
    const rawCategory = appointment.service.category?.trim() || '';
    const hasCategory = rawCategory.length > 0;
    const hasSpecialty =
      hasCategory &&
      tech.specialties.some((spec) =>
        isSpecialtyMatchingCategory(spec, { category_name: rawCategory }),
      );

    if (hasSpecialty) {
      score += 60;
      matchReasons.push(`Đúng chuyên môn: ${rawCategory}`);
    }

    // 3. Vị trí địa lý / Cùng quận
    const techDistrict = tech.currentLocation.district?.toLowerCase() || '';
    const apptDistrict = appointment.customer.district?.toLowerCase() || '';
    if (techDistrict && apptDistrict && techDistrict.includes(apptDistrict)) {
      score += 40;
      matchReasons.push('Đang ở cùng khu vực');
    }

    // 4. Tải công việc (Càng rảnh điểm càng cao)
    const availableSlots = (tech.maxDailyCapacity || 4) - (tech.assignedJobsCount || 0);
    if (availableSlots > 0 && !hasErrorConflict) {
      score += availableSlots * 15;
      if (tech.assignedJobsCount === 0) {
        matchReasons.push('Chưa có lịch hẹn trong ngày');
      } else {
        matchReasons.push(`Còn ${availableSlots} chỗ trống`);
      }
    }

    // 5. Đánh giá chất lượng
    score += Math.round((tech.rating || 4.5) * 4);

    return {
      technician: tech,
      score,
      isBestMatch: false,
      matchReasons,
      conflicts,
      hasErrorConflict,
    };
  });

  // Sắp xếp điểm từ cao xuống thấp
  ranked.sort((a, b) => b.score - a.score);

  // Đánh dấu Best Match cho KTV có điểm cao nhất, không có lỗi xung đột và đáp ứng chuyên môn (nếu đơn có danh mục)
  const topCandidate = ranked[0];
  const reqCategory = appointment.service.category?.trim() || '';
  const topHasSpecialty =
    !reqCategory ||
    Boolean(
      topCandidate?.technician.specialties.some((s) =>
        isSpecialtyMatchingCategory(s, { category_name: reqCategory }),
      ),
    );

  if (
    topCandidate &&
    !topCandidate.hasErrorConflict &&
    topCandidate.score > 40 &&
    topHasSpecialty
  ) {
    topCandidate.isBestMatch = true;
  }

  return ranked;
}


import Decimal from 'decimal.js';
import { PayrollClosedRow, PayrollPreviewRow } from '../types';

/**
 * Calculates updated preview amounts for totalIncome and actualReceived
 * using exact decimal arithmetic.
 *
 * Rules from backend specification:
 * - advance: tạm ứng — trừ vào actual_received
 * - commissionBonus: hoa hồng — cộng vào total_income (và do đó tăng actual_received tương ứng)
 */
export function calculateRowPreview(
  originalRow: PayrollPreviewRow,
  newAdvance: number | string,
  newCommission: number | string,
): { totalIncome: string; actualReceived: string } {
  try {
    const origIncome = new Decimal(originalRow.totalIncome || '0');
    const origActual = new Decimal(originalRow.actualReceived || '0');

    const origCommission = new Decimal(originalRow.commissionBonus || '0');
    const origAdvance = new Decimal(originalRow.advance || '0');

    const nextCommission = new Decimal(newCommission || '0');
    const nextAdvance = new Decimal(newAdvance || '0');

    const diffCommission = nextCommission.minus(origCommission);
    const diffAdvance = nextAdvance.minus(origAdvance);

    const nextIncome = origIncome.plus(diffCommission);
    const nextActual = origActual.plus(diffCommission).minus(diffAdvance);

    return {
      totalIncome: nextIncome.toFixed(2),
      actualReceived: nextActual.toFixed(2),
    };
  } catch (err) {
    console.error('Calculation error in calculateRowPreview:', err);
    return {
      totalIncome: originalRow.totalIncome,
      actualReceived: originalRow.actualReceived,
    };
  }
}

export interface PayrollTotals {
  count: number;
  totalWeekdayShifts: string;
  totalSundayShifts: string;
  totalShifts: string;
  totalShiftPay: string;
  totalFine: string;
  totalAttendanceBonus: string;
  totalResponsibilityAllowance: string;
  totalCommissionBonus: string;
  totalAdvance: string;
  totalIncome: string;
  totalActualReceived: string;
}

/**
 * Safely sums up all columns across all rows using Decimal.js
 */
export function calculateColumnTotals(
  rows: (PayrollPreviewRow | PayrollClosedRow)[],
  manualOverrides?: Record<number, { advance: number; commissionBonus: number }>,
): PayrollTotals {
  let weekdayShifts = new Decimal(0);
  let sundayShifts = new Decimal(0);
  let shifts = new Decimal(0);
  let shiftPay = new Decimal(0);
  let fine = new Decimal(0);
  let attendanceBonus = new Decimal(0);
  let responsibilityAllowance = new Decimal(0);
  let commissionBonus = new Decimal(0);
  let advance = new Decimal(0);
  let totalIncome = new Decimal(0);
  let actualReceived = new Decimal(0);

  for (const row of rows) {
    try {
      weekdayShifts = weekdayShifts.plus(new Decimal(row.totalWeekdayShifts || '0'));
      sundayShifts = sundayShifts.plus(new Decimal(row.totalSundayShifts || '0'));
      shifts = shifts.plus(new Decimal(row.totalShifts || '0'));
      shiftPay = shiftPay.plus(new Decimal(row.totalShiftPay || '0'));
      fine = fine.plus(new Decimal(row.totalFine || '0'));
      attendanceBonus = attendanceBonus.plus(new Decimal(row.attendanceBonus || '0'));
      responsibilityAllowance = responsibilityAllowance.plus(
        new Decimal(row.responsibilityAllowance || '0'),
      );

      const override = manualOverrides?.[row.user.id];
      if (override && 'alreadyClosed' in row && !row.alreadyClosed) {
        const preview = calculateRowPreview(
          row as PayrollPreviewRow,
          override.advance,
          override.commissionBonus,
        );
        commissionBonus = commissionBonus.plus(new Decimal(override.commissionBonus));
        advance = advance.plus(new Decimal(override.advance));
        totalIncome = totalIncome.plus(new Decimal(preview.totalIncome));
        actualReceived = actualReceived.plus(new Decimal(preview.actualReceived));
      } else {
        commissionBonus = commissionBonus.plus(new Decimal(row.commissionBonus || '0'));
        advance = advance.plus(new Decimal(row.advance || '0'));
        totalIncome = totalIncome.plus(new Decimal(row.totalIncome || '0'));
        actualReceived = actualReceived.plus(new Decimal(row.actualReceived || '0'));
      }
    } catch (e) {
      console.warn('Error calculating totals for row', row, e);
    }
  }

  return {
    count: rows.length,
    totalWeekdayShifts: weekdayShifts.toFixed(1),
    totalSundayShifts: sundayShifts.toFixed(1),
    totalShifts: shifts.toFixed(1),
    totalShiftPay: shiftPay.toFixed(2),
    totalFine: fine.toFixed(2),
    totalAttendanceBonus: attendanceBonus.toFixed(2),
    totalResponsibilityAllowance: responsibilityAllowance.toFixed(2),
    totalCommissionBonus: commissionBonus.toFixed(2),
    totalAdvance: advance.toFixed(2),
    totalIncome: totalIncome.toFixed(2),
    totalActualReceived: actualReceived.toFixed(2),
  };
}

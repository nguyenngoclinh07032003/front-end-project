import { OfficeRequestItem } from '../types/order.types';

export interface ResolvedTechnicianInfo {
  technician_id?: number | string | null;
  technician_name?: string | null;
  technician_code?: string | null;
  phone?: string | null;
}

/**
 * Trích xuất thông tin Kỹ thuật viên phụ trách từ nhiều nguồn fallback của Backend:
 * 1. order.assigned_technician
 * 2. order.technician
 * 3. order.visits[0].technician hoặc order.visits[0].assigned_technician
 * 4. order.lead_technician / order.worker
 * 5. order.technician_name / order.assigned_technician_name
 */
export function getOrderTechnicianInfo(order?: Partial<OfficeRequestItem> | null): ResolvedTechnicianInfo | null {
  if (!order) return null;

  const raw = order as unknown as Record<string, unknown>;
  const assigned = order.assigned_technician;
  const tech = order.technician;
  const visitTech = (order.visits?.[0] as unknown as Record<string, unknown>)?.technician as Record<string, unknown> | undefined;
  const visitAssigned = (order.visits?.[0] as unknown as Record<string, unknown>)?.assigned_technician as Record<string, unknown> | undefined;
  const leadTech = raw?.lead_technician as Record<string, unknown> | undefined;
  const worker = raw?.worker as Record<string, unknown> | undefined;

  const techName =
    assigned?.technician_name?.trim() ||
    tech?.full_name?.trim() ||
    ((tech as unknown as Record<string, unknown>)?.technician_name as string)?.trim() ||
    ((tech as unknown as Record<string, unknown>)?.name as string)?.trim() ||
    ((visitTech?.full_name as string) || '')?.trim() ||
    ((visitTech?.technician_name as string) || '')?.trim() ||
    ((visitTech?.name as string) || '')?.trim() ||
    ((visitAssigned?.technician_name as string) || '')?.trim() ||
    ((leadTech?.full_name as string) || '')?.trim() ||
    ((leadTech?.technician_name as string) || '')?.trim() ||
    ((worker?.full_name as string) || '')?.trim() ||
    ((raw?.technician_name as string) || '')?.trim() ||
    ((raw?.assigned_technician_name as string) || '')?.trim();

  if (!techName) return null;

  const techCode =
    assigned?.technician_code?.trim() ||
    tech?.employee_code?.trim() ||
    ((tech as unknown as Record<string, unknown>)?.technician_code as string)?.trim() ||
    ((visitTech?.employee_code as string) || '')?.trim() ||
    ((visitTech?.technician_code as string) || '')?.trim() ||
    ((visitAssigned?.technician_code as string) || '')?.trim() ||
    ((raw?.technician_code as string) || '')?.trim() ||
    ((raw?.employee_code as string) || '')?.trim();

  const techPhone =
    assigned?.phone?.trim() ||
    ((tech as unknown as Record<string, unknown>)?.phone as string)?.trim() ||
    ((visitTech?.phone as string) || '')?.trim() ||
    ((visitAssigned?.phone as string) || '')?.trim() ||
    ((raw?.technician_phone as string) || '')?.trim() ||
    ((raw?.phone as string) || '')?.trim();

  const techId =
    assigned?.technician_id ||
    tech?.technician_id ||
    ((visitTech?.technician_id as number) || undefined) ||
    ((visitAssigned?.technician_id as number) || undefined) ||
    ((raw?.technician_id as number) || undefined);

  return {
    technician_id: techId,
    technician_name: techName,
    technician_code: techCode,
    phone: techPhone,
  };
}

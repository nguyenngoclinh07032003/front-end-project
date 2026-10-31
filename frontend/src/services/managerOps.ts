export type ReceivableStatus = 'upcoming' | 'due' | 'overdue' | 'settled';
export type JobStatus = 'pending' | 'assigned' | 'in_progress' | 'overdue' | 'follow_up' | 'done' | 'exception';
export type JobKind = 'service' | 'warranty';
export type WarrantyStatus = 'pending' | 'approved' | 'rejected';
export type CoverageDecision = 'in_warranty' | 'partial' | 'out_of_warranty';
export type TechAvailability = 'available' | 'on_job' | 'off';
export type ReportPeriod = 'today' | '7d' | '30d' | 'month';
export type ConflictCode = 'overlap' | 'off' | 'outside_shift' | 'over_capacity';

export interface Receivable {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  service: string;
  amount: number;
  paid: number;
  dueDate: string;
  followUpNote: string;
  nextFollowUp: string;
  updatedAt: string;
}

export interface Technician {
  id: string;
  name: string;
  phone: string;
  skill: string;
  zone: string;
  capacity: number;
  shiftStart: string;
  shiftEnd: string;
  dayOff: boolean;
}

export interface Job {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  address: string;
  service: string;
  scheduledAt: string;
  durationMinutes: number;
  status: JobStatus;
  technicianId: string;
  kind: JobKind;
  exceptionDetail: string;
  followUpNote: string;
  createdAt: string;
  lastNotifiedAt: string;
}

export interface WarrantyRequest {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  device: string;
  issue: string;
  requestedAt: string;
  scheduledAt: string;
  durationMinutes: number;
  status: WarrantyStatus;
  decisionNote: string;
  coverage: CoverageDecision | '';
  coverageNote: string;
  technicianId: string;
  jobId: string;
}

export interface Conflict {
  code: ConflictCode;
  message: string;
}

export interface ManagerBadges {
  receivables: number;
  dispatch: number;
  jobs: number;
  warranty: number;
  schedule: number;
  reports: number;
}

export interface WorkloadStat {
  technicianId: string;
  name: string;
  jobs: number;
  hours: number;
  done: number;
}

export interface OperationalReport {
  jobsInPeriod: number;
  completed: number;
  openJobs: number;
  overdue: number;
  followUp: number;
  exceptions: number;
  serviceRequests: number;
  warrantyRequests: number;
  approvedWarranty: number;
  rejectedWarranty: number;
  outstandingInPeriod: number;
  overdueOutstanding: number;
  statusCounts: { status: JobStatus; count: number }[];
  workload: WorkloadStat[];
}

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  pending: 'Chờ xử lý',
  assigned: 'Đã phân công',
  in_progress: 'Đang thực hiện',
  overdue: 'Quá hạn',
  follow_up: 'Cần theo dõi',
  done: 'Hoàn thành',
  exception: 'Ngoại lệ',
};

export const RECEIVABLE_STATUS_LABEL: Record<ReceivableStatus, string> = {
  upcoming: 'Chưa đến hạn',
  due: 'Đến hạn',
  overdue: 'Quá hạn',
  settled: 'Đã thu',
};

export const WARRANTY_STATUS_LABEL: Record<WarrantyStatus, string> = {
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
};

export const COVERAGE_LABEL: Record<CoverageDecision, string> = {
  in_warranty: 'Trong hạn bảo hành',
  partial: 'Bảo hành một phần',
  out_of_warranty: 'Ngoài hạn bảo hành',
};

export const TECHNICIANS: Technician[] = [];

const STORAGE_RECEIVABLES = 'hrmss_mgr_receivables_empty_v2';
const STORAGE_JOBS = 'hrmss_mgr_jobs_empty_v2';
const STORAGE_WARRANTIES = 'hrmss_mgr_warranties_empty_v2';

const JOB_STATUSES: JobStatus[] = ['pending', 'assigned', 'in_progress', 'overdue', 'follow_up', 'done', 'exception'];

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 60));
}

export function todayKey(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function shiftDay(dayOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  return todayKey(date);
}

function at(dayOffset: number, hour: number, minute = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export function localKey(value: string): string {
  return todayKey(new Date(value));
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount);
}

export function formatDay(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString('vi-VN');
  }
  return new Date(value).toLocaleDateString('vi-VN');
}

export function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(value: string): string {
  if (!value) return '—';
  return `${formatDay(value)} ${formatTime(value)}`;
}

export function timeRange(job: Pick<Job, 'scheduledAt' | 'durationMinutes'>): string {
  const end = new Date(new Date(job.scheduledAt).getTime() + job.durationMinutes * 60000);
  return `${formatTime(job.scheduledAt)}–${formatTime(end.toISOString())}`;
}

export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function outstandingOf(receivable: Receivable): number {
  return Math.max(0, receivable.amount - receivable.paid);
}

export function receivableStatus(receivable: Receivable, today = todayKey()): ReceivableStatus {
  if (outstandingOf(receivable) <= 0) return 'settled';
  if (receivable.dueDate < today) return 'overdue';
  if (receivable.dueDate === today) return 'due';
  return 'upcoming';
}

export function technicianById(id: string): Technician | undefined {
  return TECHNICIANS.find((technician) => technician.id === id);
}

export function technicianName(id: string): string {
  return technicianById(id)?.name || 'Chưa phân công';
}

function endMs(item: { scheduledAt: string; durationMinutes: number }): number {
  return new Date(item.scheduledAt).getTime() + item.durationMinutes * 60000;
}

function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

function parseHm(value: string): number {
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
}

function readList<T>(key: string, seed: () => T[]): T[] {
  if (typeof window === 'undefined') return seed();
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const seeded = seed();
      localStorage.setItem(key, JSON.stringify(seeded));
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as T[] : seed();
  } catch {
    return seed();
  }
}

function writeList<T>(key: string, value: T[]): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function seedReceivables(): Receivable[] {
  // Chưa nối API: khởi tạo danh sách trống, không sinh dữ liệu mẫu.
  return [];
}

function seedJobs(): Job[] {
  // Chưa nối API: khởi tạo danh sách trống, không sinh dữ liệu mẫu.
  return [];
}

function seedWarranties(): WarrantyRequest[] {
  // Chưa nối API: khởi tạo danh sách trống, không sinh dữ liệu mẫu.
  return [];
}

export function getTechnicians(): Technician[] {
  return TECHNICIANS;
}

export async function getReceivables(): Promise<Receivable[]> {
  await delay();
  return readList(STORAGE_RECEIVABLES, seedReceivables);
}

export async function getJobs(): Promise<Job[]> {
  await delay();
  return readList(STORAGE_JOBS, seedJobs);
}

export async function getWarranties(): Promise<WarrantyRequest[]> {
  await delay();
  return readList(STORAGE_WARRANTIES, seedWarranties);
}

export async function updateReceivableFollowUp(id: string, note: string, nextFollowUp: string): Promise<Receivable> {
  await delay();
  const trimmed = note.trim();
  if (!trimmed) throw new Error('Nhập nội dung theo dõi công nợ.');
  const rows = readList(STORAGE_RECEIVABLES, seedReceivables);
  const current = rows.find((row) => row.id === id);
  if (!current) throw new Error('Không tìm thấy khoản phải thu.');
  const updated: Receivable = { ...current, followUpNote: trimmed, nextFollowUp, updatedAt: new Date().toISOString() };
  writeList(STORAGE_RECEIVABLES, rows.map((row) => (row.id === id ? updated : row)));
  return updated;
}

function occupies(job: Job): boolean {
  return job.status !== 'done';
}

export function findScheduleConflicts(
  jobs: Job[],
  candidate: { id: string; scheduledAt: string; durationMinutes: number },
  technicianId: string,
): Conflict[] {
  const technician = technicianById(technicianId);
  if (!technician) return [{ code: 'off', message: 'Không tìm thấy kỹ thuật viên.' }];

  const conflicts: Conflict[] = [];
  if (technician.dayOff) {
    conflicts.push({ code: 'off', message: `${technician.name} đang nghỉ, không nhận ca mới.` });
  }

  const start = new Date(candidate.scheduledAt);
  const startMin = minutesOfDay(start);
  const endMin = startMin + candidate.durationMinutes;
  if (startMin < parseHm(technician.shiftStart) || endMin > parseHm(technician.shiftEnd)) {
    conflicts.push({
      code: 'outside_shift',
      message: `Khung ${formatTime(candidate.scheduledAt)}–${formatTime(new Date(endMs(candidate)).toISOString())} nằm ngoài ca ${technician.shiftStart}–${technician.shiftEnd}.`,
    });
  }

  const overlaps = jobs.filter((job) => {
    if (job.id === candidate.id || job.technicianId !== technicianId || !occupies(job)) return false;
    const jobStart = new Date(job.scheduledAt).getTime();
    const candidateStart = start.getTime();
    return candidateStart < endMs(job) && jobStart < endMs(candidate);
  });
  overlaps.forEach((job) => {
    conflicts.push({ code: 'overlap', message: `Trùng lịch với ${job.code} (${timeRange(job)}) — ${job.service}.` });
  });

  const sameDay = jobs.filter((job) => (
    job.id !== candidate.id
    && job.technicianId === technicianId
    && occupies(job)
    && localKey(job.scheduledAt) === localKey(candidate.scheduledAt)
  ));
  if (sameDay.length >= technician.capacity) {
    conflicts.push({
      code: 'over_capacity',
      message: `${technician.name} đã đủ ${technician.capacity} việc trong ngày ${formatDay(candidate.scheduledAt)}.`,
    });
  }

  return conflicts;
}

export function technicianAvailability(technician: Technician, jobs: Job[]): TechAvailability {
  if (technician.dayOff) return 'off';
  const busy = jobs.some((job) => job.technicianId === technician.id && job.status === 'in_progress');
  return busy ? 'on_job' : 'available';
}

export function jobsOnDay(jobs: Job[], technicianId: string, day: string): Job[] {
  return jobs
    .filter((job) => job.technicianId === technicianId && localKey(job.scheduledAt) === day)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}

export function workloadCount(jobs: Job[], technicianId: string, day = todayKey()): number {
  return jobsOnDay(jobs, technicianId, day).filter(occupies).length;
}

export async function assignTechnician(jobId: string, technicianId: string): Promise<{ job: Job; conflicts: Conflict[] }> {
  await delay();
  const jobs = readList(STORAGE_JOBS, seedJobs);
  const current = jobs.find((job) => job.id === jobId);
  if (!current) throw new Error('Không tìm thấy công việc.');
  if (!technicianById(technicianId)) throw new Error('Không tìm thấy kỹ thuật viên.');
  const conflicts = findScheduleConflicts(jobs, current, technicianId);
  if (conflicts.length) return { job: current, conflicts };
  const status: JobStatus = current.status === 'pending' ? 'assigned' : current.status;
  const updated: Job = { ...current, technicianId, status };
  writeList(STORAGE_JOBS, jobs.map((job) => (job.id === jobId ? updated : job)));
  return { job: updated, conflicts: [] };
}

export async function notifyAssignment(jobId: string): Promise<Job> {
  await delay();
  const jobs = readList(STORAGE_JOBS, seedJobs);
  const current = jobs.find((job) => job.id === jobId);
  if (!current) throw new Error('Không tìm thấy công việc.');
  if (!current.technicianId) throw new Error('Chưa có kỹ thuật viên để gửi thông báo.');
  const updated: Job = { ...current, lastNotifiedAt: new Date().toISOString() };
  writeList(STORAGE_JOBS, jobs.map((job) => (job.id === jobId ? updated : job)));
  return updated;
}

export async function decideWarranty(id: string, status: 'approved' | 'rejected', note: string): Promise<WarrantyRequest> {
  await delay();
  const rows = readList(STORAGE_WARRANTIES, seedWarranties);
  const current = rows.find((row) => row.id === id);
  if (!current) throw new Error('Không tìm thấy yêu cầu bảo hành.');
  const updated: WarrantyRequest = { ...current, status, decisionNote: note.trim() };
  writeList(STORAGE_WARRANTIES, rows.map((row) => (row.id === id ? updated : row)));
  return updated;
}

export async function assignWarrantyTechnician(id: string, technicianId: string): Promise<{ warranty: WarrantyRequest; conflicts: Conflict[] }> {
  await delay();
  const warranties = readList(STORAGE_WARRANTIES, seedWarranties);
  const current = warranties.find((row) => row.id === id);
  if (!current) throw new Error('Không tìm thấy yêu cầu bảo hành.');
  if (current.status !== 'approved') throw new Error('Chỉ giao kỹ thuật viên khi yêu cầu đã được duyệt.');
  if (!technicianById(technicianId)) throw new Error('Không tìm thấy kỹ thuật viên.');

  const jobs = readList(STORAGE_JOBS, seedJobs);
  const candidateId = current.jobId || `job_${current.id}`;
  const conflicts = findScheduleConflicts(jobs, { id: candidateId, scheduledAt: current.scheduledAt, durationMinutes: current.durationMinutes }, technicianId);
  if (conflicts.length) return { warranty: current, conflicts };

  let nextJobs = jobs;
  const existing = jobs.find((job) => job.id === candidateId);
  if (existing) {
    const status: JobStatus = existing.status === 'pending' ? 'assigned' : existing.status;
    nextJobs = jobs.map((job) => (job.id === existing.id ? { ...job, technicianId, status, kind: 'warranty' } : job));
  } else {
    const created: Job = {
      id: candidateId,
      code: current.code,
      customerName: current.customerName,
      phone: current.phone,
      address: 'Theo hồ sơ bảo hành',
      service: current.issue,
      scheduledAt: current.scheduledAt,
      durationMinutes: current.durationMinutes,
      status: 'assigned',
      technicianId,
      kind: 'warranty',
      exceptionDetail: '',
      followUpNote: '',
      createdAt: current.requestedAt,
      lastNotifiedAt: '',
    };
    nextJobs = [...jobs, created];
  }
  writeList(STORAGE_JOBS, nextJobs);
  const updated: WarrantyRequest = { ...current, technicianId, jobId: candidateId };
  writeList(STORAGE_WARRANTIES, warranties.map((row) => (row.id === id ? updated : row)));
  return { warranty: updated, conflicts: [] };
}

export async function recordWarrantyCoverage(id: string, coverage: CoverageDecision, note: string): Promise<WarrantyRequest> {
  await delay();
  const rows = readList(STORAGE_WARRANTIES, seedWarranties);
  const current = rows.find((row) => row.id === id);
  if (!current) throw new Error('Không tìm thấy yêu cầu bảo hành.');
  if (current.status === 'pending') throw new Error('Duyệt hoặc từ chối yêu cầu trước khi ghi nhận phạm vi bảo hành.');
  const updated: WarrantyRequest = { ...current, coverage, coverageNote: note.trim() };
  writeList(STORAGE_WARRANTIES, rows.map((row) => (row.id === id ? updated : row)));
  return updated;
}

export function inPeriod(value: string, period: ReportPeriod, now = new Date()): boolean {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, Number(value.slice(8, 10)), 12)
    : new Date(value);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  if (period === 'today') return date.getTime() >= start.getTime() && date.getTime() < end.getTime();
  if (period === '7d') {
    const from = new Date(start);
    from.setDate(from.getDate() - 6);
    return date.getTime() >= from.getTime() && date.getTime() < end.getTime();
  }
  if (period === '30d') {
    const from = new Date(start);
    from.setDate(from.getDate() - 29);
    return date.getTime() >= from.getTime() && date.getTime() < end.getTime();
  }
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return date.getTime() >= monthStart.getTime() && date.getTime() < monthEnd.getTime();
}

export function buildOperationalReport(jobs: Job[], warranties: WarrantyRequest[], receivables: Receivable[], period: ReportPeriod): OperationalReport {
  const scheduled = jobs.filter((job) => inPeriod(job.scheduledAt, period));
  const requested = jobs.filter((job) => inPeriod(job.createdAt, period));
  const warrantyInPeriod = warranties.filter((row) => inPeriod(row.requestedAt, period));
  const statusCounts = JOB_STATUSES.map((status) => ({
    status,
    count: scheduled.filter((job) => job.status === status).length,
  }));
  const workload = TECHNICIANS.map((technician) => {
    const owned = scheduled.filter((job) => job.technicianId === technician.id);
    return {
      technicianId: technician.id,
      name: technician.name,
      jobs: owned.length,
      hours: Math.round((owned.reduce((sum, job) => sum + job.durationMinutes, 0) / 60) * 10) / 10,
      done: owned.filter((job) => job.status === 'done').length,
    };
  });
  const openReceivables = receivables.filter((row) => receivableStatus(row) !== 'settled' && inPeriod(row.dueDate, period));
  const overdueOutstanding = receivables
    .filter((row) => receivableStatus(row) === 'overdue')
    .reduce((sum, row) => sum + outstandingOf(row), 0);

  return {
    jobsInPeriod: scheduled.length,
    completed: scheduled.filter((job) => job.status === 'done').length,
    openJobs: scheduled.filter((job) => job.status === 'pending' || job.status === 'assigned' || job.status === 'in_progress').length,
    overdue: scheduled.filter((job) => job.status === 'overdue').length,
    followUp: scheduled.filter((job) => job.status === 'follow_up').length,
    exceptions: scheduled.filter((job) => job.status === 'exception').length,
    serviceRequests: requested.filter((job) => job.kind === 'service').length,
    warrantyRequests: warrantyInPeriod.length,
    approvedWarranty: warrantyInPeriod.filter((row) => row.status === 'approved').length,
    rejectedWarranty: warrantyInPeriod.filter((row) => row.status === 'rejected').length,
    outstandingInPeriod: openReceivables.reduce((sum, row) => sum + outstandingOf(row), 0),
    overdueOutstanding,
    statusCounts,
    workload,
  };
}

export async function getManagerBadges(): Promise<ManagerBadges> {
  await delay();
  const receivables = readList(STORAGE_RECEIVABLES, seedReceivables);
  const jobs = readList(STORAGE_JOBS, seedJobs);
  const warranties = readList(STORAGE_WARRANTIES, seedWarranties);
  const today = todayKey();
  return {
    receivables: receivables.filter((row) => receivableStatus(row) === 'overdue' || receivableStatus(row) === 'due').length,
    dispatch: jobs.filter((job) => !job.technicianId && job.status !== 'done').length,
    jobs: jobs.filter((job) => job.status === 'pending' || job.status === 'overdue' || job.status === 'follow_up' || job.status === 'exception').length,
    warranty: warranties.filter((row) => row.status === 'pending').length,
    schedule: jobs.filter((job) => job.technicianId && localKey(job.scheduledAt) === today && job.status !== 'done').length,
    reports: 0,
  };
}


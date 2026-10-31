import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Icon from '../../components/Icon';
import {
  COVERAGE_LABEL,
  JOB_STATUS_LABEL,
  RECEIVABLE_STATUS_LABEL,
  WARRANTY_STATUS_LABEL,
  assignTechnician,
  assignWarrantyTechnician,
  buildOperationalReport,
  decideWarranty,
  findScheduleConflicts,
  formatDateTime,
  formatDay,
  formatTime,
  formatVnd,
  getJobs,
  getReceivables,
  getTechnicians,
  getWarranties,
  jobsOnDay,
  normalizeSearch,
  notifyAssignment,
  outstandingOf,
  receivableStatus,
  recordWarrantyCoverage,
  technicianAvailability,
  technicianById,
  technicianName,
  timeRange,
  todayKey,
  updateReceivableFollowUp,
  workloadCount,
  type Conflict,
  type CoverageDecision,
  type Job,
  type JobStatus,
  type Receivable,
  type ReceivableStatus,
  type ReportPeriod,
  type Technician,
  type WarrantyRequest,
  type WarrantyStatus,
} from '../../services/managerOps';

export type ManagerTab = 'receivables' | 'dispatch' | 'jobs' | 'warranty' | 'schedule' | 'reports';

export const MANAGER_NAV: { id: ManagerTab; label: string; icon: string; group: string }[] = [
  { id: 'receivables', label: 'Công nợ phải thu', icon: 'payments', group: 'VẬN HÀNH' },
  { id: 'dispatch', label: 'Điều phối kỹ thuật', icon: 'engineering', group: 'VẬN HÀNH' },
  { id: 'jobs', label: 'Công việc', icon: 'assignment', group: 'VẬN HÀNH' },
  { id: 'warranty', label: 'Bảo hành', icon: 'verified', group: 'VẬN HÀNH' },
  { id: 'schedule', label: 'Lịch làm việc', icon: 'calendar_month', group: 'LỊCH & BÁO CÁO' },
  { id: 'reports', label: 'Báo cáo vận hành', icon: 'monitoring', group: 'LỊCH & BÁO CÁO' },
];

type ToastType = 'success' | 'error' | 'info';

interface ManagerWorkspaceProps {
  tab: ManagerTab;
  refreshKey: number;
  onToast: (message: string, type?: ToastType) => void;
  onChanged: () => void;
}

function PageHead({ icon, title, description, children }: { icon: string; title: string; description: string; children?: ReactNode }) {
  return (
    <div className="admin-header-bar">
      <div className="admin-title-wrap">
        <div className="admin-title-icon">
          <Icon name={icon} />
        </div>
        <div className="admin-title-text">
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function StatusBadge({ label, tone }: { label: string; tone: 'ok' | 'bad' | 'warn' | 'info' | 'muted' }) {
  const toneClass = tone === 'ok' ? 'admin-badge-active' : tone === 'bad' ? 'admin-badge-locked' : `admin-badge-${tone}`;
  return (
    <span className={`admin-badge ${toneClass}`}>
      <span className="admin-badge-dot" />
      {label}
    </span>
  );
}

function receivableTone(status: ReceivableStatus): 'ok' | 'bad' | 'warn' | 'info' {
  if (status === 'settled') return 'ok';
  if (status === 'overdue') return 'bad';
  if (status === 'due') return 'warn';
  return 'info';
}

function jobTone(status: JobStatus): 'ok' | 'bad' | 'warn' | 'info' | 'muted' {
  if (status === 'done') return 'ok';
  if (status === 'overdue' || status === 'exception') return 'bad';
  if (status === 'follow_up' || status === 'pending') return 'warn';
  if (status === 'in_progress') return 'info';
  return 'muted';
}

function warrantyTone(status: WarrantyStatus): 'ok' | 'bad' | 'warn' {
  if (status === 'approved') return 'ok';
  if (status === 'rejected') return 'bad';
  return 'warn';
}

function Modal({ title, icon, onClose, children, footer }: { title: string; icon: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal-box mgr-modal" onClick={(event) => event.stopPropagation()}>
        <div className="admin-modal-header">
          <h3>
            <Icon name={icon} />
            <span>{title}</span>
          </h3>
          <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Đóng">
            <Icon name="close" />
          </button>
        </div>
        <div className="admin-modal-body">{children}</div>
        {footer && <div className="admin-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

function EmptyRow({ colSpan, title, text }: { colSpan: number; title: string; text: string }) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <div className="admin-empty-state">
          <div className="admin-empty-icon">
            <Icon name="search_off" />
          </div>
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
      </td>
    </tr>
  );
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function JobDetailModal({ job, onClose }: { job: Job; onClose: () => void }) {
  const technician = technicianById(job.technicianId);
  return (
    <Modal title={`Chi tiết ${job.code}`} icon="assignment" onClose={onClose} footer={
      <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>Đóng</button>
    }>
      <div className="mgr-detail-grid">
        <div><span>Khách hàng</span><strong>{job.customerName}</strong></div>
        <div><span>Điện thoại</span><strong>{job.phone}</strong></div>
        <div><span>Dịch vụ</span><strong>{job.service}</strong></div>
        <div><span>Loại</span><strong>{job.kind === 'warranty' ? 'Bảo hành' : 'Dịch vụ'}</strong></div>
        <div><span>Lịch</span><strong>{formatDay(job.scheduledAt)} · {timeRange(job)}</strong></div>
        <div><span>Trạng thái</span><StatusBadge label={JOB_STATUS_LABEL[job.status]} tone={jobTone(job.status)} /></div>
        <div><span>Kỹ thuật viên</span><strong>{technician ? `${technician.name} · ${technician.phone}` : 'Chưa phân công'}</strong></div>
        <div><span>Thông báo phân công</span><strong>{job.lastNotifiedAt ? formatDateTime(job.lastNotifiedAt) : 'Chưa gửi'}</strong></div>
      </div>
      <p className="mgr-address">{job.address}</p>
      {job.followUpNote && <div className="mgr-note-box"><strong>Theo dõi:</strong> {job.followUpNote}</div>}
      {job.exceptionDetail && (
        <div className="mgr-conflict">
          <strong>Chi tiết ngoại lệ</strong>
          <p>{job.exceptionDetail}</p>
        </div>
      )}
    </Modal>
  );
}

function ReceivablesPanel({ refreshKey, onToast, onChanged }: Omit<ManagerWorkspaceProps, 'tab'>) {
  const [rows, setRows] = useState<Receivable[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | ReceivableStatus>('all');
  const [editing, setEditing] = useState<Receivable | null>(null);
  const [note, setNote] = useState('');
  const [nextFollowUp, setNextFollowUp] = useState('');

  useEffect(() => {
    let cancelled = false;
    getReceivables().then((data) => {
      if (!cancelled) setRows(data);
    }).catch(() => onToast('Không tải được danh sách công nợ.', 'error'));
    return () => { cancelled = true; };
  }, [refreshKey, onToast]);

  const filtered = useMemo(() => {
    const needle = normalizeSearch(query);
    return rows.filter((row) => {
      const current = receivableStatus(row);
      const matchesStatus = status === 'all' || current === status;
      const haystack = normalizeSearch(`${row.code} ${row.customerName} ${row.phone} ${row.service}`);
      return matchesStatus && (!needle || haystack.includes(needle));
    });
  }, [rows, query, status]);

  const totals = useMemo(() => {
    const open = rows.filter((row) => receivableStatus(row) !== 'settled');
    return {
      outstanding: open.reduce((sum, row) => sum + outstandingOf(row), 0),
      overdue: rows.filter((row) => receivableStatus(row) === 'overdue').length,
      due: rows.filter((row) => receivableStatus(row) === 'due').length,
      follow: open.filter((row) => row.nextFollowUp && row.nextFollowUp <= todayKey()).length,
    };
  }, [rows]);

  const saveFollowUp = async () => {
    if (!editing) return;
    try {
      await updateReceivableFollowUp(editing.id, note, nextFollowUp);
      setEditing(null);
      onToast('Đã cập nhật theo dõi công nợ.');
      onChanged();
    } catch (error) {
      onToast(errorMessage(error, 'Không lưu được theo dõi.'), 'error');
    }
  };

  return (
    <>
      <PageHead icon="payments" title="Công nợ phải thu" description="Xem danh sách, tìm kiếm, lọc theo hạn, theo dõi số dư và cập nhật nội dung nhắc nợ." />
      <div className="admin-metrics-grid">
        <Metric label="Dư nợ còn lại" value={formatVnd(totals.outstanding)} icon="account_balance_wallet" tone="blue" />
        <Metric label="Khoản quá hạn" value={String(totals.overdue)} icon="event_busy" tone="red" />
        <Metric label="Đến hạn hôm nay" value={String(totals.due)} icon="today" tone="purple" />
        <Metric label="Cần nhắc trong hôm nay" value={String(totals.follow)} icon="notifications" tone="green" />
      </div>
      <div className="admin-filter-bar">
        <div className="admin-filter-inputs">
          <div className="admin-search-box">
            <Icon name="search" />
            <input className="admin-search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm mã, khách hàng, số điện thoại, dịch vụ" />
          </div>
          <select className="admin-select" value={status} onChange={(event) => setStatus(event.target.value as 'all' | ReceivableStatus)}>
            <option value="all">Mọi trạng thái hạn</option>
            <option value="overdue">Quá hạn</option>
            <option value="due">Đến hạn</option>
            <option value="upcoming">Chưa đến hạn</option>
            <option value="settled">Đã thu</option>
          </select>
        </div>
      </div>
      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Khoản phải thu</th>
                <th>Dịch vụ</th>
                <th>Dư nợ</th>
                <th>Hạn thu</th>
                <th>Trạng thái</th>
                <th>Theo dõi</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <EmptyRow colSpan={7} title="Không có khoản phù hợp" text="Đổi từ khóa hoặc bộ lọc hạn thanh toán." />}
              {filtered.map((row) => {
                const current = receivableStatus(row);
                return (
                  <tr key={row.id}>
                    <td>
                      <div className="admin-user-name">{row.code}</div>
                      <div className="admin-user-email">{row.customerName}</div>
                      <div className="admin-user-phone">{row.phone}</div>
                    </td>
                    <td>{row.service}</td>
                    <td>
                      <strong className={current === 'overdue' ? 'mgr-money danger' : 'mgr-money'}>{formatVnd(outstandingOf(row))}</strong>
                      <div className="admin-user-email">Tổng {formatVnd(row.amount)}</div>
                    </td>
                    <td>{formatDay(row.dueDate)}</td>
                    <td><StatusBadge label={RECEIVABLE_STATUS_LABEL[current]} tone={receivableTone(current)} /></td>
                    <td>
                      <div className="mgr-clamp">{row.followUpNote || 'Chưa có ghi chú'}</div>
                      {row.nextFollowUp && <div className="admin-user-email">Nhắc lại {formatDay(row.nextFollowUp)}</div>}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        onClick={() => {
                          setEditing(row);
                          setNote(row.followUpNote);
                          setNextFollowUp(row.nextFollowUp);
                        }}
                      >
                        Cập nhật theo dõi
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {editing && (
        <Modal
          title={`Theo dõi ${editing.code}`}
          icon="edit_note"
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditing(null)}>Hủy</button>
              <button type="button" className="admin-btn admin-btn-primary" onClick={saveFollowUp}>Lưu theo dõi</button>
            </>
          }
        >
          <p className="mgr-address">{editing.customerName} còn {formatVnd(outstandingOf(editing))}. Hạn {formatDay(editing.dueDate)}.</p>
          <div className="admin-form-group">
            <label className="admin-form-label">Nội dung theo dõi</label>
            <textarea className="admin-form-textarea" rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Đã gọi, khách hẹn thanh toán..." />
          </div>
          <div className="admin-form-group">
            <label className="admin-form-label">Ngày nhắc tiếp theo</label>
            <input className="admin-form-input" type="date" value={nextFollowUp} onChange={(event) => setNextFollowUp(event.target.value)} />
          </div>
        </Modal>
      )}
    </>
  );
}

function Metric({ label, value, icon, tone }: { label: string; value: string; icon: string; tone: 'blue' | 'green' | 'red' | 'purple' }) {
  return (
    <div className="admin-metric-card">
      <div className="admin-metric-info">
        <span>{label}</span>
        <div className="admin-metric-value mgr-metric-value">{value}</div>
      </div>
      <div className={`admin-metric-icon ${tone}`}>
        <Icon name={icon} />
      </div>
    </div>
  );
}

function DispatchPanel({ refreshKey, onToast, onChanged }: Omit<ManagerWorkspaceProps, 'tab'>) {
  const technicians = getTechnicians();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [techId, setTechId] = useState('');
  const [query, setQuery] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);

  useEffect(() => {
    let cancelled = false;
    getJobs().then((data) => {
      if (cancelled) return;
      setJobs(data);
      setSelectedId((current) => current || data.find((job) => job.status !== 'done')?.id || '');
    }).catch(() => onToast('Không tải được danh sách điều phối.', 'error'));
    return () => { cancelled = true; };
  }, [refreshKey, onToast]);

  const queue = useMemo(() => {
    const needle = normalizeSearch(query);
    return jobs
      .filter((job) => job.status !== 'done')
      .filter((job) => !onlyOpen || !job.technicianId)
      .filter((job) => !needle || normalizeSearch(`${job.code} ${job.customerName} ${job.service} ${job.address}`).includes(needle))
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  }, [jobs, query, onlyOpen]);

  const selected = jobs.find((job) => job.id === selectedId) || null;

  useEffect(() => {
    if (!queue.length || queue.some((job) => job.id === selectedId)) return;
    setSelectedId(queue[0].id);
    setConflicts([]);
  }, [queue, selectedId]);

  const runCheck = (job: Job, technician: string) => {
    const found = findScheduleConflicts(jobs, job, technician);
    setConflicts(found);
    onToast(found.length ? found[0].message : 'Không trùng lịch. Có thể phân công.', found.length ? 'error' : 'success');
    return found;
  };

  const assign = async () => {
    if (!selected || !techId) {
      onToast('Chọn công việc và kỹ thuật viên.', 'info');
      return;
    }
    try {
      const result = await assignTechnician(selected.id, techId);
      if (result.conflicts.length) {
        setConflicts(result.conflicts);
        onToast(result.conflicts[0].message, 'error');
        return;
      }
      setConflicts([]);
      onToast(selected.technicianId ? `Đã đổi người nhận ${selected.code} sang ${technicianName(techId)}.` : `Đã phân công ${selected.code} cho ${technicianName(techId)}.`);
      onChanged();
    } catch (error) {
      onToast(errorMessage(error, 'Không phân công được.'), 'error');
    }
  };

  const notify = async () => {
    if (!selected) return;
    try {
      const updated = await notifyAssignment(selected.id);
      onToast(`Đã gửi thông báo phân công tới ${technicianName(updated.technicianId)} cho ${updated.code}.`);
      onChanged();
    } catch (error) {
      onToast(errorMessage(error, 'Không gửi được thông báo.'), 'error');
    }
  };

  return (
    <>
      <PageHead icon="engineering" title="Điều phối kỹ thuật viên" description="Xem kỹ thuật viên đang rảnh, tải việc trong ngày, kiểm tra trùng lịch rồi phân công, đổi người hoặc gửi thông báo." />
      <div className="mgr-split">
        <div>
          <div className="admin-filter-bar">
            <div className="admin-filter-inputs">
              <div className="admin-search-box">
                <Icon name="search" />
                <input className="admin-search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm công việc cần giao" />
              </div>
              <button type="button" className={`mgr-chip ${onlyOpen ? 'active' : ''}`} onClick={() => setOnlyOpen((value) => !value)}>
                {onlyOpen ? 'Đang hiện việc chưa giao' : 'Đang hiện mọi việc còn mở'}
              </button>
            </div>
          </div>
          <div className="mgr-stack">
            {queue.length === 0 && <div className="admin-empty-state"><h3>Không còn việc trong bộ lọc</h3><p>Bỏ lọc việc chưa giao để đổi người nhận.</p></div>}
            {queue.map((job) => (
              <button type="button" key={job.id} className={`mgr-pick ${selectedId === job.id ? 'selected' : ''}`} onClick={() => { setSelectedId(job.id); setConflicts([]); }}>
                <div>
                  <strong>{job.code}</strong>
                  <span>{job.kind === 'warranty' ? 'Bảo hành' : 'Dịch vụ'}</span>
                </div>
                <p>{job.service}</p>
                <small>{formatDay(job.scheduledAt)} · {timeRange(job)} · {technicianName(job.technicianId)}</small>
                <StatusBadge label={JOB_STATUS_LABEL[job.status]} tone={jobTone(job.status)} />
              </button>
            ))}
          </div>
        </div>
        <div className="mgr-side">
          {!selected && <div className="admin-empty-state"><h3>Chọn một công việc</h3><p>Danh sách bên trái dùng để phân công.</p></div>}
          {selected && (
            <>
              <div className="mgr-side-head">
                <h2>{selected.code}</h2>
                <p>{selected.customerName} · {formatDay(selected.scheduledAt)} {timeRange(selected)}</p>
                <p>{selected.address}</p>
              </div>
              <div className="mgr-chips">
                <span className="mgr-chip active">Kỹ thuật viên</span>
              </div>
              <div className="mgr-stack">
                {technicians.map((technician) => {
                  const availability = technicianAvailability(technician, jobs);
                  const load = workloadCount(jobs, technician.id, localDay(selected.scheduledAt));
                  const ratio = Math.min(100, Math.round((load / technician.capacity) * 100));
                  return (
                    <button
                      type="button"
                      key={technician.id}
                      className={`mgr-tech-card ${techId === technician.id ? 'selected' : ''} ${availability === 'off' ? 'disabled' : ''}`}
                      onClick={() => { setTechId(technician.id); setConflicts([]); }}
                    >
                      <div className="mgr-tech-top">
                        <strong>{technician.name}</strong>
                        <StatusBadge
                          label={availability === 'off' ? 'Nghỉ' : availability === 'on_job' ? 'Đang đi ca' : 'Sẵn sàng'}
                          tone={availability === 'off' ? 'muted' : availability === 'on_job' ? 'info' : 'ok'}
                        />
                      </div>
                      <p>{technician.skill} · {technician.zone}</p>
                      <div className="mgr-load-label">Tải ngày {formatDay(selected.scheduledAt)}: {load}/{technician.capacity} việc</div>
                      <div className="mgr-bar"><span style={{ width: `${ratio}%` }} className={ratio >= 100 ? 'full' : ''} /></div>
                    </button>
                  );
                })}
              </div>
              {conflicts.length > 0 && (
                <div className="mgr-conflict">
                  <strong>Lịch bị trùng hoặc không nhận được ca</strong>
                  {conflicts.map((conflict) => <p key={conflict.message}>{conflict.message}</p>)}
                </div>
              )}
              <div className="mgr-actions">
                <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => techId && runCheck(selected, techId)}>Kiểm tra trùng lịch</button>
                <button type="button" className="admin-btn admin-btn-primary admin-btn-sm" onClick={assign}>
                  {selected.technicianId ? 'Đổi kỹ thuật viên' : 'Phân công'}
                </button>
                <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={notify}>Gửi thông báo phân công</button>
              </div>
              {selected.lastNotifiedAt && <p className="admin-user-email">Đã báo lúc {formatDateTime(selected.lastNotifiedAt)}</p>}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function localDay(value: string): string {
  return todayKey(new Date(value));
}

function JobsPanel({ refreshKey, onToast }: Omit<ManagerWorkspaceProps, 'tab' | 'onChanged'>) {
  const technicians = getTechnicians();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [queue, setQueue] = useState<'all' | 'pending' | 'overdue' | 'follow_up'>('all');
  const [status, setStatus] = useState<'all' | JobStatus>('all');
  const [techId, setTechId] = useState('all');
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<Job | null>(null);

  useEffect(() => {
    let cancelled = false;
    getJobs().then((data) => {
      if (!cancelled) setJobs(data);
    }).catch(() => onToast('Không tải được công việc.', 'error'));
    return () => { cancelled = true; };
  }, [refreshKey, onToast]);

  const filtered = useMemo(() => {
    const needle = normalizeSearch(query);
    return jobs.filter((job) => {
      const queueOk = queue === 'all' || job.status === queue;
      const statusOk = status === 'all' || job.status === status;
      const techOk = techId === 'all' || (techId === 'none' ? !job.technicianId : job.technicianId === techId);
      const textOk = !needle || normalizeSearch(`${job.code} ${job.customerName} ${job.service} ${job.address} ${job.exceptionDetail}`).includes(needle);
      return queueOk && statusOk && techOk && textOk;
    });
  }, [jobs, queue, status, techId, query]);

  const counts = {
    pending: jobs.filter((job) => job.status === 'pending').length,
    overdue: jobs.filter((job) => job.status === 'overdue').length,
    follow: jobs.filter((job) => job.status === 'follow_up').length,
    exception: jobs.filter((job) => job.status === 'exception').length,
  };

  return (
    <>
      <PageHead icon="assignment" title="Công việc vận hành" description="Xem việc chờ xử lý, quá hạn, cần theo dõi, lọc theo trạng thái hoặc kỹ thuật viên và mở chi tiết ngoại lệ." />
      <div className="admin-metrics-grid">
        <Metric label="Chờ xử lý" value={String(counts.pending)} icon="pending_actions" tone="purple" />
        <Metric label="Quá hạn" value={String(counts.overdue)} icon="event_busy" tone="red" />
        <Metric label="Cần theo dõi" value={String(counts.follow)} icon="schedule" tone="blue" />
        <Metric label="Ngoại lệ" value={String(counts.exception)} icon="report" tone="green" />
      </div>
      <div className="mgr-chips">
        {([['all', 'Tất cả'], ['pending', 'Chờ xử lý'], ['overdue', 'Quá hạn'], ['follow_up', 'Cần theo dõi']] as const).map(([id, label]) => (
          <button type="button" key={id} className={`mgr-chip ${queue === id ? 'active' : ''}`} onClick={() => { setQueue(id); setStatus('all'); }}>{label}</button>
        ))}
      </div>
      <div className="admin-filter-bar">
        <div className="admin-filter-inputs">
          <div className="admin-search-box">
            <Icon name="search" />
            <input className="admin-search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm mã, khách, địa chỉ, nội dung ngoại lệ" />
          </div>
          <select className="admin-select" value={status} onChange={(event) => { setStatus(event.target.value as 'all' | JobStatus); setQueue('all'); }}>
            <option value="all">Mọi trạng thái</option>
            {Object.entries(JOB_STATUS_LABEL).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <select className="admin-select" value={techId} onChange={(event) => setTechId(event.target.value)}>
            <option value="all">Mọi kỹ thuật viên</option>
            <option value="none">Chưa phân công</option>
            {technicians.map((technician) => <option key={technician.id} value={technician.id}>{technician.name}</option>)}
          </select>
        </div>
      </div>
      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Công việc</th>
                <th>Lịch</th>
                <th>Kỹ thuật viên</th>
                <th>Trạng thái</th>
                <th>Ngoại lệ / theo dõi</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <EmptyRow colSpan={6} title="Không có công việc" text="Đổi hàng chờ hoặc bộ lọc." />}
              {filtered.map((job) => (
                <tr key={job.id}>
                  <td>
                    <div className="admin-user-name">{job.code} · {job.customerName}</div>
                    <div className="admin-user-email">{job.service}</div>
                  </td>
                  <td>{formatDay(job.scheduledAt)}<div className="admin-user-email">{timeRange(job)}</div></td>
                  <td>{technicianName(job.technicianId)}</td>
                  <td><StatusBadge label={JOB_STATUS_LABEL[job.status]} tone={jobTone(job.status)} /></td>
                  <td><div className="mgr-clamp">{job.exceptionDetail || job.followUpNote || '—'}</div></td>
                  <td>
                    <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => setDetail(job)}>Xem chi tiết</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {detail && <JobDetailModal job={detail} onClose={() => setDetail(null)} />}
    </>
  );
}

function WarrantyPanel({ refreshKey, onToast, onChanged }: Omit<ManagerWorkspaceProps, 'tab'>) {
  const technicians = getTechnicians();
  const [rows, setRows] = useState<WarrantyRequest[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [decision, setDecision] = useState<{ row: WarrantyRequest; status: 'approved' | 'rejected' } | null>(null);
  const [note, setNote] = useState('');
  const [assigning, setAssigning] = useState<WarrantyRequest | null>(null);
  const [techId, setTechId] = useState('');
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [coverageRow, setCoverageRow] = useState<WarrantyRequest | null>(null);
  const [coverage, setCoverage] = useState<CoverageDecision>('in_warranty');
  const [coverageNote, setCoverageNote] = useState('');

  const load = () => {
    Promise.all([getWarranties(), getJobs()]).then(([warrantyRows, jobRows]) => {
      setRows(warrantyRows);
      setJobs(jobRows);
    }).catch(() => onToast('Không tải được yêu cầu bảo hành.', 'error'));
  };

  useEffect(() => {
    load();
  }, [refreshKey]);

  const submitDecision = async () => {
    if (!decision) return;
    try {
      await decideWarranty(decision.row.id, decision.status, note);
      setDecision(null);
      onToast(decision.status === 'approved' ? `Đã duyệt ${decision.row.code}.` : `Đã từ chối ${decision.row.code}.`);
      onChanged();
    } catch (error) {
      onToast(errorMessage(error, 'Không lưu được quyết định.'), 'error');
    }
  };

  const submitAssign = async () => {
    if (!assigning || !techId) {
      onToast('Chọn kỹ thuật viên nhận ca bảo hành.', 'info');
      return;
    }
    const preview = findScheduleConflicts(jobs, { id: assigning.jobId || assigning.id, scheduledAt: assigning.scheduledAt, durationMinutes: assigning.durationMinutes }, techId);
    if (preview.length) {
      setConflicts(preview);
      onToast(preview[0].message, 'error');
      return;
    }
    try {
      const result = await assignWarrantyTechnician(assigning.id, techId);
      if (result.conflicts.length) {
        setConflicts(result.conflicts);
        onToast(result.conflicts[0].message, 'error');
        return;
      }
      setAssigning(null);
      setConflicts([]);
      onToast(`Đã giao ${assigning.code} cho ${technicianName(techId)}.`);
      onChanged();
    } catch (error) {
      onToast(errorMessage(error, 'Không giao được ca bảo hành.'), 'error');
    }
  };

  const submitCoverage = async () => {
    if (!coverageRow) return;
    try {
      await recordWarrantyCoverage(coverageRow.id, coverage, coverageNote);
      setCoverageRow(null);
      onToast(`Đã ghi nhận phạm vi bảo hành cho ${coverageRow.code}.`);
      onChanged();
    } catch (error) {
      onToast(errorMessage(error, 'Không ghi được phạm vi bảo hành.'), 'error');
    }
  };

  return (
    <>
      <PageHead icon="verified" title="Yêu cầu bảo hành" description="Duyệt hoặc từ chối, giao kỹ thuật viên cho ca đã duyệt và ghi nhận quyết định còn hạn hay ngoài hạn." />
      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Yêu cầu</th>
                <th>Thiết bị</th>
                <th>Lịch đề xuất</th>
                <th>Quyết định</th>
                <th>Phạm vi</th>
                <th>Kỹ thuật viên</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className="admin-user-name">{row.code}</div>
                    <div className="admin-user-email">{row.customerName}</div>
                  </td>
                  <td>{row.device}<div className="mgr-clamp">{row.issue}</div></td>
                  <td>{formatDay(row.scheduledAt)}<div className="admin-user-email">{formatTime(row.scheduledAt)}</div></td>
                  <td>
                    <StatusBadge label={WARRANTY_STATUS_LABEL[row.status]} tone={warrantyTone(row.status)} />
                    {row.decisionNote && <div className="mgr-clamp">{row.decisionNote}</div>}
                  </td>
                  <td>{row.coverage ? COVERAGE_LABEL[row.coverage] : 'Chưa ghi nhận'}</td>
                  <td>{technicianName(row.technicianId)}</td>
                  <td>
                    <div className="mgr-table-actions">
                      <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => { setDecision({ row, status: 'approved' }); setNote(row.decisionNote); }}>Duyệt</button>
                      <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => { setDecision({ row, status: 'rejected' }); setNote(row.decisionNote); }}>Từ chối</button>
                      <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" disabled={row.status !== 'approved'} onClick={() => { setAssigning(row); setTechId(row.technicianId); setConflicts([]); }}>Giao KTV</button>
                      <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" disabled={row.status === 'pending'} onClick={() => { setCoverageRow(row); setCoverage(row.coverage || 'in_warranty'); setCoverageNote(row.coverageNote); }}>Phạm vi BH</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {decision && (
        <Modal
          title={decision.status === 'approved' ? `Duyệt ${decision.row.code}` : `Từ chối ${decision.row.code}`}
          icon={decision.status === 'approved' ? 'check_circle' : 'cancel'}
          onClose={() => setDecision(null)}
          footer={
            <>
              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setDecision(null)}>Hủy</button>
              <button type="button" className="admin-btn admin-btn-primary" onClick={submitDecision}>Xác nhận</button>
            </>
          }
        >
          <p className="mgr-address">{decision.row.device}. {decision.row.issue}</p>
          <div className="admin-form-group">
            <label className="admin-form-label">Ghi chú quyết định</label>
            <textarea className="admin-form-textarea" rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
        </Modal>
      )}
      {assigning && (
        <Modal
          title={`Giao kỹ thuật viên cho ${assigning.code}`}
          icon="engineering"
          onClose={() => setAssigning(null)}
          footer={
            <>
              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setAssigning(null)}>Hủy</button>
              <button type="button" className="admin-btn admin-btn-primary" onClick={submitAssign}>Phân công</button>
            </>
          }
        >
          <p className="mgr-address">Lịch đề xuất {formatDay(assigning.scheduledAt)} {formatTime(assigning.scheduledAt)}. Hệ thống chặn nếu nghỉ, trùng ca, ngoài giờ hoặc đủ việc trong ngày.</p>
          <div className="admin-form-group">
            <label className="admin-form-label">Kỹ thuật viên</label>
            <select className="admin-form-select" value={techId} onChange={(event) => { setTechId(event.target.value); setConflicts([]); }}>
              <option value="">Chọn người nhận</option>
              {technicians.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.name} · {technician.dayOff ? 'Nghỉ' : `${workloadCount(jobs, technician.id, localDay(assigning.scheduledAt))}/${technician.capacity} việc`}
                </option>
              ))}
            </select>
          </div>
          {conflicts.map((conflict) => <div key={conflict.message} className="mgr-conflict"><p>{conflict.message}</p></div>)}
        </Modal>
      )}
      {coverageRow && (
        <Modal
          title={`Phạm vi bảo hành ${coverageRow.code}`}
          icon="fact_check"
          onClose={() => setCoverageRow(null)}
          footer={
            <>
              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setCoverageRow(null)}>Hủy</button>
              <button type="button" className="admin-btn admin-btn-primary" onClick={submitCoverage}>Ghi nhận</button>
            </>
          }
        >
          <div className="admin-form-group">
            <label className="admin-form-label">Quyết định phạm vi</label>
            <select className="admin-form-select" value={coverage} onChange={(event) => setCoverage(event.target.value as CoverageDecision)}>
              {Object.entries(COVERAGE_LABEL).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </div>
          <div className="admin-form-group">
            <label className="admin-form-label">Diễn giải</label>
            <textarea className="admin-form-textarea" rows={3} value={coverageNote} onChange={(event) => setCoverageNote(event.target.value)} />
          </div>
        </Modal>
      )}
    </>
  );
}

function SchedulePanel({ refreshKey, onToast }: Omit<ManagerWorkspaceProps, 'tab' | 'onChanged'>) {
  const technicians = getTechnicians();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [techId, setTechId] = useState(technicians.find((technician) => !technician.dayOff)?.id || technicians[0].id);
  const [day, setDay] = useState(todayKey());
  const [detail, setDetail] = useState<Job | null>(null);

  useEffect(() => {
    let cancelled = false;
    getJobs().then((data) => {
      if (!cancelled) setJobs(data);
    }).catch(() => onToast('Không tải được lịch làm việc.', 'error'));
    return () => { cancelled = true; };
  }, [refreshKey, onToast]);

  const technician = technicianById(techId);
  const dayJobs = jobsOnDay(jobs, techId, day);
  const upcoming = jobs
    .filter((job) => job.technicianId === techId && job.status !== 'done' && localDay(job.scheduledAt) > day)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
    .slice(0, 6);
  const load = dayJobs.filter((job) => job.status !== 'done').length;
  const hours = Math.round((dayJobs.reduce((sum, job) => sum + job.durationMinutes, 0) / 60) * 10) / 10;

  return (
    <>
      <PageHead icon="calendar_month" title="Lịch làm việc kỹ thuật viên" description="Xem việc được giao, lịch trong ngày, các ca sắp tới, chi tiết từng ca và tải công việc của người được chọn.">
        <div className="mgr-inline-filters">
          <select className="admin-select" value={techId} onChange={(event) => setTechId(event.target.value)}>
            {technicians.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <input className="admin-form-input" type="date" value={day} onChange={(event) => setDay(event.target.value)} />
        </div>
      </PageHead>
      {technician && (
        <div className="admin-metrics-grid">
          <Metric label="Việc trong ngày" value={`${load}/${technician.capacity}`} icon="work" tone="blue" />
          <Metric label="Giờ đã xếp" value={`${hours} giờ`} icon="schedule" tone="purple" />
          <Metric label="Ca làm việc" value={`${technician.shiftStart}–${technician.shiftEnd}`} icon="badge" tone="green" />
          <Metric label="Trạng thái" value={technician.dayOff ? 'Nghỉ' : technicianAvailability(technician, jobs) === 'on_job' ? 'Đang đi ca' : 'Sẵn sàng'} icon="engineering" tone="red" />
        </div>
      )}
      <div className="mgr-split">
        <div className="admin-table-card mgr-panel">
          <h2>Lịch ngày {formatDay(day)}</h2>
          {dayJobs.length === 0 && <div className="admin-empty-state"><h3>Không có việc được giao</h3><p>Chọn ngày khác hoặc kỹ thuật viên khác.</p></div>}
          {dayJobs.map((job) => (
            <button type="button" key={job.id} className="mgr-slot" onClick={() => setDetail(job)}>
              <strong>{timeRange(job)}</strong>
              <span>
                <b>{job.code}</b> · {job.service}
                <small>{job.customerName} · {job.address}</small>
              </span>
              <StatusBadge label={JOB_STATUS_LABEL[job.status]} tone={jobTone(job.status)} />
            </button>
          ))}
        </div>
        <div className="admin-table-card mgr-panel">
          <h2>Việc sắp tới</h2>
          {upcoming.length === 0 && <div className="admin-empty-state"><h3>Chưa có ca sau ngày đang xem</h3><p>Các việc đã giao ở những ngày sau sẽ hiện ở đây.</p></div>}
          {upcoming.map((job) => (
            <button type="button" key={job.id} className="mgr-slot" onClick={() => setDetail(job)}>
              <strong>{formatDay(job.scheduledAt)}</strong>
              <span>
                <b>{job.code}</b> · {formatTime(job.scheduledAt)}
                <small>{job.service}</small>
              </span>
              <StatusBadge label={JOB_STATUS_LABEL[job.status]} tone={jobTone(job.status)} />
            </button>
          ))}
        </div>
      </div>
      {detail && <JobDetailModal job={detail} onClose={() => setDetail(null)} />}
    </>
  );
}

function ReportsPanel({ refreshKey, onToast }: Omit<ManagerWorkspaceProps, 'tab' | 'onChanged'>) {
  const [period, setPeriod] = useState<ReportPeriod>('7d');
  const [report, setReport] = useState<ReturnType<typeof buildOperationalReport> | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getJobs(), getWarranties(), getReceivables()]).then(([jobs, warranties, receivables]) => {
      if (!cancelled) setReport(buildOperationalReport(jobs, warranties, receivables, period));
    }).catch(() => onToast('Không tải được báo cáo.', 'error'));
    return () => { cancelled = true; };
  }, [refreshKey, period, onToast]);

  if (!report) return <div className="admin-empty-state"><h3>Đang tổng hợp số liệu</h3></div>;
  const maxStatus = Math.max(1, ...report.statusCounts.map((item) => item.count));

  return (
    <>
      <PageHead icon="monitoring" title="Báo cáo vận hành" description="Tổng quan vận hành, thống kê yêu cầu, trạng thái công việc và tải của kỹ thuật viên. Đổi kỳ để lọc lại toàn bộ số liệu.">
        <select className="admin-select" value={period} onChange={(event) => setPeriod(event.target.value as ReportPeriod)}>
          <option value="today">Hôm nay</option>
          <option value="7d">7 ngày</option>
          <option value="30d">30 ngày</option>
          <option value="month">Tháng này</option>
        </select>
      </PageHead>
      <div className="admin-metrics-grid">
        <Metric label="Công việc trong kỳ" value={String(report.jobsInPeriod)} icon="assignment" tone="blue" />
        <Metric label="Hoàn thành" value={String(report.completed)} icon="task_alt" tone="green" />
        <Metric label="Quá hạn trong kỳ" value={String(report.overdue)} icon="event_busy" tone="red" />
        <Metric label="Dư nợ đến hạn trong kỳ" value={formatVnd(report.outstandingInPeriod)} icon="payments" tone="purple" />
      </div>
      <div className="mgr-split">
        <div className="admin-table-card mgr-panel">
          <h2>Thống kê yêu cầu</h2>
          <ul className="mgr-stat-list">
            <li><span>Yêu cầu dịch vụ tạo trong kỳ</span><strong>{report.serviceRequests}</strong></li>
            <li><span>Yêu cầu bảo hành trong kỳ</span><strong>{report.warrantyRequests}</strong></li>
            <li><span>Bảo hành đã duyệt</span><strong>{report.approvedWarranty}</strong></li>
            <li><span>Bảo hành từ chối</span><strong>{report.rejectedWarranty}</strong></li>
            <li><span>Việc đang mở</span><strong>{report.openJobs}</strong></li>
            <li><span>Việc cần theo dõi</span><strong>{report.followUp}</strong></li>
            <li><span>Ngoại lệ</span><strong>{report.exceptions}</strong></li>
            <li><span>Dư nợ quá hạn hiện tại</span><strong>{formatVnd(report.overdueOutstanding)}</strong></li>
          </ul>
        </div>
        <div className="admin-table-card mgr-panel">
          <h2>Trạng thái công việc</h2>
          {report.statusCounts.map((item) => (
            <div key={item.status} className="mgr-bar-row">
              <span>{JOB_STATUS_LABEL[item.status]}</span>
              <div className="mgr-bar"><span style={{ width: `${(item.count / maxStatus) * 100}%` }} /></div>
              <strong>{item.count}</strong>
            </div>
          ))}
        </div>
      </div>
      <div className="admin-table-card">
        <div className="mgr-panel-head"><h2>Tải công việc theo kỹ thuật viên</h2></div>
        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Kỹ thuật viên</th>
                <th>Số việc trong kỳ</th>
                <th>Giờ xếp lịch</th>
                <th>Đã hoàn thành</th>
              </tr>
            </thead>
            <tbody>
              {report.workload.map((row) => (
                <tr key={row.technicianId}>
                  <td>{row.name}</td>
                  <td>{row.jobs}</td>
                  <td>{row.hours}</td>
                  <td>{row.done}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export default function ManagerWorkspace({ tab, refreshKey, onToast, onChanged }: ManagerWorkspaceProps) {
  if (tab === 'receivables') return <ReceivablesPanel refreshKey={refreshKey} onToast={onToast} onChanged={onChanged} />;
  if (tab === 'dispatch') return <DispatchPanel refreshKey={refreshKey} onToast={onToast} onChanged={onChanged} />;
  if (tab === 'jobs') return <JobsPanel refreshKey={refreshKey} onToast={onToast} />;
  if (tab === 'warranty') return <WarrantyPanel refreshKey={refreshKey} onToast={onToast} onChanged={onChanged} />;
  if (tab === 'schedule') return <SchedulePanel refreshKey={refreshKey} onToast={onToast} />;
  return <ReportsPanel refreshKey={refreshKey} onToast={onToast} />;
}

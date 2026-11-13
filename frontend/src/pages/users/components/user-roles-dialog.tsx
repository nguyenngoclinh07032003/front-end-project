import { useEffect, useMemo, useState } from 'react';
import { parseApiError } from '@/lib/api-error';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ShieldCheck,
  Loader2,
  Check,
  AlertCircle,
  Sparkles,
  Wrench,
  Plus,
  X,
} from 'lucide-react';
import { formatRoleName, UserListItem } from '../types';
import { useRoleOptions, useUpdateUserRoles } from '../api';
import { isTechnicianRoleName } from './user-create-dialog';
import { useActiveCategoriesQuery } from '@/pages/services/api/services.queries';

const DEFAULT_PRESET_SPECIALTIES = [
  'Điều hòa - Máy lạnh',
  'Tủ lạnh - Tủ đông',
  'Máy giặt - Máy sấy',
  'Bình nóng lạnh',
  'Lò vi sóng - Bếp từ',
  'Điện nước gia dụng',
  'Bảo dưỡng & Vệ sinh thiết bị',
];

interface Props {
  user: UserListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function UserRolesDialog({ user, open, onOpenChange, onSuccess }: Props) {
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [customSpecialtyInput, setCustomSpecialtyInput] = useState('');

  const rolesMutation = useUpdateUserRoles();
  const isSubmitting = rolesMutation.isPending;
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch available roles
  const { data: roles = [], isLoading: isLoadingRoles } = useRoleOptions({
    enabled: open,
  });

  const isTechnicianSelected = selectedRoleIds.some((id) => {
    const role = roles.find((r) => r.id === id);
    return role ? isTechnicianRoleName(role.name) : false;
  });

  const { data: activeCategories } = useActiveCategoriesQuery(
    open && isTechnicianSelected,
  );

  const availableSpecialties = useMemo(() => {
    const set = new Set<string>(DEFAULT_PRESET_SPECIALTIES);
    if (activeCategories && Array.isArray(activeCategories)) {
      activeCategories.forEach((cat: any) => {
        if (cat.name) set.add(cat.name);
      });
    }
    return Array.from(set);
  }, [activeCategories]);

  useEffect(() => {
    if (user && open) {
      const initialIds = (user.roles || []).map((r) => r.id);
      setSelectedRoleIds(initialIds);
      setErrorMsg('');

      // Try load existing specialties if user exists in mock technician storage
      try {
        const raw = localStorage.getItem('hrmss_mock_technicians_v1');
        if (raw) {
          const list = JSON.parse(raw);
          const found = list.find(
            (t: any) =>
              t.name === user.fullName ||
              t.email === user.email ||
              t.employeeCode === user.employeeCode,
          );
          if (found && Array.isArray(found.specialties)) {
            setSelectedSpecialties(found.specialties);
          } else {
            setSelectedSpecialties([]);
          }
        }
      } catch {
        setSelectedSpecialties([]);
      }
    }
  }, [user, open]);

  const toggleRole = (roleId: number) => {
    setSelectedRoleIds((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId],
    );
  };

  const handleToggleSpecialty = (spec: string) => {
    setSelectedSpecialties((prev) =>
      prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec],
    );
  };

  const handleAddCustomSpecialty = () => {
    const trimmed = customSpecialtyInput.trim();
    if (!trimmed) return;
    if (!selectedSpecialties.includes(trimmed)) {
      setSelectedSpecialties((prev) => [...prev, trimmed]);
    }
    setCustomSpecialtyInput('');
  };

  const handleSelectAllSpecialties = () => {
    setSelectedSpecialties([...availableSpecialties]);
  };

  const handleClearAllSpecialties = () => {
    setSelectedSpecialties([]);
  };

  const handleSave = async () => {
    if (!user) return;
    setErrorMsg('');

    const initialRoleIds = (user.roles || []).map((r) => r.id);

    // Calculate diff
    const addedRoleIds = selectedRoleIds.filter((id) => !initialRoleIds.includes(id));
    const removedRoleIds = initialRoleIds.filter((id) => !selectedRoleIds.includes(id));

    if (addedRoleIds.length === 0 && removedRoleIds.length === 0) {
      // If technician specialties were changed, still save them
      if (isTechnicianSelected) {
        try {
          const STORAGE_KEY = 'hrmss_mock_technicians_v1';
          const rawTechs = localStorage.getItem(STORAGE_KEY);
          const currentTechs = rawTechs ? JSON.parse(rawTechs) : [];
          const idx = currentTechs.findIndex(
            (t: any) =>
              t.name === user.fullName ||
              t.email === user.email ||
              t.employeeCode === user.employeeCode,
          );
          if (idx >= 0) {
            currentTechs[idx].specialties = selectedSpecialties;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(currentTechs));
            toast.success(`Đã cập nhật chuyên môn kỹ thuật cho ${user.fullName}!`);
          }
        } catch (e) {
          console.warn('Sync error:', e);
        }
      }
      toast.info('Không có thay đổi vai trò nào');
      onOpenChange(false);
      return;
    }

    try {
      await rolesMutation.mutateAsync({
        userId: user.id,
        addRoleIds: addedRoleIds,
        removeRoleIds: removedRoleIds,
      });

      // Sync mock technician specialties
      if (isTechnicianSelected) {
        try {
          const STORAGE_KEY = 'hrmss_mock_technicians_v1';
          const rawTechs = localStorage.getItem(STORAGE_KEY);
          const currentTechs = rawTechs ? JSON.parse(rawTechs) : [];
          const idx = currentTechs.findIndex(
            (t: any) =>
              t.name === user.fullName ||
              t.email === user.email ||
              t.employeeCode === user.employeeCode,
          );
          if (idx >= 0) {
            currentTechs[idx].specialties = selectedSpecialties;
          } else {
            currentTechs.push({
              id: `tech_${user.id}`,
              name: user.fullName,
              employeeCode: user.employeeCode || `KTV-${user.id}`,
              avatar: user.avatarUrl || 'media/avatars/300-1.png',
              phone: user.phone || '—',
              email: user.email,
              status: 'AVAILABLE',
              specialties:
                selectedSpecialties.length > 0
                  ? selectedSpecialties
                  : ['Điều hòa - Máy lạnh'],
              rating: 5.0,
              completedJobs: 0,
              currentLocation: {
                district: 'Quận Cầu Giấy',
                address: 'Hà Nội',
                lat: 21.0285,
                lng: 105.8542,
              },
              shift: {
                name: 'Ca hành chính',
                startTime: '08:00',
                endTime: '17:30',
              },
              maxDailyCapacity: 4,
              assignedJobsCount: 0,
              assignedAppointments: [],
            });
          }
          localStorage.setItem(STORAGE_KEY, JSON.stringify(currentTechs));
        } catch (e) {
          console.warn('Sync error:', e);
        }
      }

      toast.success(`Đã cập nhật vai trò cho ${user.fullName} thành công!`);
      onSuccess?.();
      onOpenChange(false);
    } catch (e) {
      setErrorMsg(
        parseApiError(e, 'Có lỗi xảy ra khi cập nhật vai trò.').message,
      );
    }
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            Gán vai trò & quyền hạn
          </DialogTitle>
          <DialogDescription>
            Cấu hình vai trò hệ thống cho{' '}
            <strong className="text-foreground">{user.fullName}</strong> (@{user.username}).
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4 py-2">
          {/* Real-time effect banner */}
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-primary text-xs flex items-start gap-2.5">
            <Sparkles className="size-4 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              Quyền hạn có hiệu lực ngay trong yêu cầu tiếp theo của nhân viên qua Redis Cache. Không yêu cầu đăng xuất.
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Danh sách vai trò
              </span>
              <span className="text-[11px] text-muted-foreground font-medium">
                Đã chọn {selectedRoleIds.length} vai trò
              </span>
            </div>

            {isLoadingRoles ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Đang tải danh sách vai trò...
              </div>
            ) : roles.length === 0 ? (
              <div className="p-4 rounded-lg bg-muted/30 text-center text-xs text-muted-foreground italic">
                Chưa có vai trò nào trong hệ thống.
              </div>
            ) : (
              <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                {roles.map((role) => {
                  const isSelected = selectedRoleIds.includes(role.id);
                  const isTech = isTechnicianRoleName(role.name);
                  return (
                    <div
                      key={role.id}
                      onClick={() => toggleRole(role.id)}
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-primary/10 border-primary/40 shadow-xs'
                          : 'bg-background hover:bg-muted/40 border-border'
                      }`}
                    >
                      <div
                        className={`size-4 rounded flex items-center justify-center border shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-primary border-primary text-primary-foreground'
                            : 'border-input bg-background'
                        }`}
                      >
                        {isSelected && <Check className="size-3" />}
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                          {formatRoleName(role.name)}
                          {isTech && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium border border-amber-500/20">
                              Kỹ thuật viên
                            </span>
                          )}
                        </span>
                        {role.description && (
                          <span className="text-[11px] text-muted-foreground leading-relaxed">
                            {role.description}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Technician Specialties Selection Box */}
            {isTechnicianSelected && (
              <div className="mt-2 p-3.5 rounded-xl border border-primary/30 bg-primary/5 space-y-3 animate-in fade-in-50 duration-200">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <div className="size-6 rounded-md bg-primary/20 text-primary flex items-center justify-center shrink-0">
                      <Wrench className="size-3.5" />
                    </div>
                    <div>
                      <h5 className="text-xs font-semibold text-foreground flex items-center gap-2">
                        Chuyên môn Kỹ thuật viên (Specialties)
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/20 text-primary font-medium">
                          {selectedSpecialties.length} đã chọn
                        </span>
                      </h5>
                      <p className="text-[11px] text-muted-foreground">
                        Chỉ định mảng dịch vụ và thiết bị thợ phụ trách để điều phối lịch hẹn.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 ms-auto">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-6 text-[11px] px-2"
                      onClick={handleSelectAllSpecialties}
                    >
                      Chọn tất cả
                    </Button>
                    {selectedSpecialties.length > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 text-[11px] px-2 text-muted-foreground hover:text-destructive"
                        onClick={handleClearAllSpecialties}
                      >
                        Bỏ chọn
                      </Button>
                    )}
                  </div>
                </div>

                {/* Preset Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {availableSpecialties.map((spec) => {
                    const isChosen = selectedSpecialties.includes(spec);
                    return (
                      <button
                        key={spec}
                        type="button"
                        onClick={() => handleToggleSpecialty(spec)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                          isChosen
                            ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                            : 'bg-background hover:bg-muted/80 text-foreground border-border'
                        }`}
                      >
                        {isChosen && <Check className="size-3 shrink-0" />}
                        <span>{spec}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Specialty Input */}
                <div className="flex items-center gap-2 pt-1">
                  <Input
                    value={customSpecialtyInput}
                    onChange={(e) => setCustomSpecialtyInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomSpecialty();
                      }
                    }}
                    placeholder="Thêm chuyên môn khác..."
                    className="h-8 text-xs bg-background"
                    disabled={isSubmitting}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs gap-1 shrink-0 px-3 font-medium"
                    onClick={handleAddCustomSpecialty}
                    disabled={!customSpecialtyInput.trim() || isSubmitting}
                  >
                    <Plus className="size-3" />
                    Thêm
                  </Button>
                </div>

                {/* Selected tags display */}
                {selectedSpecialties.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-primary/10">
                    <span className="text-[11px] text-muted-foreground me-1 font-medium">Đã chọn:</span>
                    {selectedSpecialties.map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/15 text-primary text-[11px] font-medium"
                      >
                        {s}
                        <button
                          type="button"
                          onClick={() => handleToggleSpecialty(s)}
                          className="hover:text-destructive cursor-pointer"
                          title="Xóa chuyên môn"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedRoleIds.length === 0 && (
            <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
              <AlertCircle className="size-4 text-amber-500 shrink-0" />
              <span>
                Cảnh báo: Nếu bỏ chọn tất cả vai trò, người dùng này sẽ không thấy menu điều hướng nào khi đăng nhập.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
              {errorMsg}
            </div>
          )}
        </DialogBody>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Hủy
          </Button>
          <Button onClick={handleSave} disabled={isSubmitting} className="gap-1.5">
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            Xác nhận & Lưu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

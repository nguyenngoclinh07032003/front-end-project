import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Loader2,
  Search,
  ShieldCheck,
  ShieldPlus,
  Wand2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  CreateRoleFormSchema,
  CreateRoleFormValues,
} from '@/schemas/role.schemas';
import {
  getModuleLabel,
  getPermissionTitle,
  PERMISSION_MODULE_MAP,
  PERMISSION_ORDER_MAP,
  PermissionItem,
} from '../types';
import { useCreateRole } from '../api';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  allPermissions: PermissionItem[];
  onSuccess?: (newRoleId: number | string) => void;
}

function toRoleCode(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^[^A-Z]+/, '')
    .slice(0, 40);
}

export function RoleCreateDialog({
  open,
  onOpenChange,
  allPermissions,
  onSuccess,
}: Props) {
  const [errorMsg, setErrorMsg] = useState('');
  const [permSearch, setPermSearch] = useState('');
  const createRole = useCreateRole();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<CreateRoleFormValues>({
    resolver: zodResolver(CreateRoleFormSchema) as any,
    defaultValues: {
      role_code: '',
      role_name: '',
      description: '',
      permission_ids: [],
    },
  });

  const selectedPermissionIds = watch('permission_ids') || [];
  const watchedRoleName = watch('role_name') || '';

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      reset();
      setErrorMsg('');
      setPermSearch('');
    }
    onOpenChange(newOpen);
  };

  const togglePermission = (id: string | number) => {
    const idStr = String(id);
    const next = selectedPermissionIds.includes(idStr)
      ? selectedPermissionIds.filter((item) => item !== idStr)
      : [...selectedPermissionIds, idStr];
    setValue('permission_ids', next);
  };

  const toggleModulePermissions = (perms: PermissionItem[]) => {
    const ids = perms.map((p) => String(p.id));
    const allSelected = ids.every((id) => selectedPermissionIds.includes(id));
    if (allSelected) {
      setValue(
        'permission_ids',
        selectedPermissionIds.filter((id) => !ids.includes(id)),
      );
    } else {
      const merged = new Set([...selectedPermissionIds, ...ids]);
      setValue('permission_ids', Array.from(merged));
    }
  };

  const handleSelectAllPermissions = () => {
    setValue(
      'permission_ids',
      allPermissions.map((p) => String(p.id)),
    );
  };

  const handleClearAllPermissions = () => {
    setValue('permission_ids', []);
  };

  const handleSuggestRoleCode = () => {
    const suggested = toRoleCode(watchedRoleName);
    if (!suggested) {
      toast.info('Nhập tên hiển thị trước để tự động sinh mã vai trò');
      return;
    }
    setValue('role_code', suggested, { shouldValidate: true });
    clearErrors('role_code');
  };

  const onSubmit = async (values: CreateRoleFormValues) => {
    setErrorMsg('');

    try {
      const payload: CreateRoleFormValues = {
        role_code: values.role_code.trim().toUpperCase(),
        role_name: values.role_name.trim(),
        description: values.description?.trim() || null,
        permission_ids: values.permission_ids || [],
      };

      const res = await createRole.mutateAsync(payload);
      toast.success(
        `Đã tạo vai trò "${res.role_name || res.role_code}" thành công!`,
      );
      onSuccess?.(res.id);
      handleClose(false);
    } catch (e) {
      const parsed = parseApiError(e, 'Có lỗi xảy ra khi tạo vai trò.');
      if (parsed.errors) {
        Object.entries(parsed.errors).forEach(([field, message]) => {
          setError(field as any, { message });
        });
      }
      if (parsed.code === 'ROLE_CODE_EXISTS' || parsed.status === 409) {
        setError('role_code', { message: 'Mã vai trò đã tồn tại.' });
        setErrorMsg('Mã vai trò đã tồn tại. Vui lòng chọn mã khác.');
      } else {
        setErrorMsg(parsed.message);
      }
    }
  };

  // Group permissions by module and sort them logically
  const permissionsByModule = useMemo(() => {
    const preferredOrder = [
      'customer_management',
      'employee_management',
      'role_permission',
      'system_settings',
      'service_orders',
      'technicians',
      'attendance',
      'salaries',
      'inventory',
    ];

    const term = permSearch.trim().toLowerCase();
    const acc: Record<string, PermissionItem[]> = {};
    for (const p of allPermissions) {
      if (term) {
        const title = getPermissionTitle(p).toLowerCase();
        const code = p.code.toLowerCase();
        const modLabel = getModuleLabel(
          PERMISSION_MODULE_MAP[p.code] || p.module || 'other',
        ).toLowerCase();
        if (!title.includes(term) && !code.includes(term) && !modLabel.includes(term)) {
          continue;
        }
      }
      const mod = PERMISSION_MODULE_MAP[p.code] || p.module || 'other';
      if (!acc[mod]) acc[mod] = [];
      acc[mod].push(p);
    }
    for (const mod of Object.keys(acc)) {
      acc[mod].sort((a, b) => {
        const orderA = PERMISSION_ORDER_MAP[a.code] ?? 999;
        const orderB = PERMISSION_ORDER_MAP[b.code] ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        return a.code.localeCompare(b.code);
      });
    }

    const ordered: Record<string, PermissionItem[]> = {};
    for (const mod of preferredOrder) {
      if (acc[mod] && acc[mod].length > 0) {
        ordered[mod] = acc[mod];
      }
    }
    for (const [mod, perms] of Object.entries(acc)) {
      if (!preferredOrder.includes(mod) && perms.length > 0) {
        ordered[mod] = perms;
      }
    }
    return ordered;
  }, [allPermissions, permSearch]);

  const moduleEntries = Object.entries(permissionsByModule);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/70 shrink-0">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldPlus className="size-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-semibold text-foreground">
                Tạo vai trò mới
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
                Khai báo vai trò và cấu hình bộ quyền truy cập ban đầu cho nhóm nhân sự.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <DialogBody className="space-y-4 px-6 py-4 overflow-y-auto flex-1 text-xs">
            {errorMsg && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/25 text-xs text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Section 1: Thông tin vai trò */}
            <div className="space-y-3.5 rounded-xl border border-border/70 bg-muted/20 p-4">
              <div className="flex items-center gap-2 border-b border-border/60 pb-2">
                <ShieldPlus className="size-3.5 text-primary" />
                <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                  1. Thông tin vai trò
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Role Name */}
                <div className="space-y-1.5">
                  <Label htmlFor="role_name" className="text-xs font-medium">
                    Tên hiển thị <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="role_name"
                    autoFocus
                    {...register('role_name')}
                    placeholder="VD: Kế toán, Quản lý kho..."
                    className={`h-9 bg-background text-xs ${
                      errors.role_name
                        ? 'border-destructive focus-visible:ring-destructive/30'
                        : ''
                    }`}
                    disabled={isSubmitting}
                  />
                  {errors.role_name && (
                    <p className="text-[11px] text-destructive">
                      {errors.role_name.message}
                    </p>
                  )}
                </div>

                {/* Role Code */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="role_code" className="text-xs font-medium">
                      Mã vai trò <span className="text-destructive">*</span>
                    </Label>
                    <button
                      type="button"
                      onClick={handleSuggestRoleCode}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer disabled:opacity-50"
                    >
                      <Wand2 className="size-3" />
                      Tự tạo từ tên
                    </button>
                  </div>
                  <Input
                    id="role_code"
                    {...register('role_code')}
                    placeholder="VD: KE_TOAN, QUAN_KHO"
                    className={`h-9 bg-background font-mono uppercase text-xs ${
                      errors.role_code
                        ? 'border-destructive focus-visible:ring-destructive/30'
                        : ''
                    }`}
                    disabled={isSubmitting}
                  />
                  {errors.role_code ? (
                    <p className="text-[11px] text-destructive">
                      {errors.role_code.message}
                    </p>
                  ) : (
                    <p className="text-[10px] text-muted-foreground">
                      Chữ in hoa, số, &quot;_&quot; (2–40 ký tự), bắt đầu bằng chữ.
                    </p>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label htmlFor="description" className="text-xs font-medium">
                  Mô tả vai trò{' '}
                  <span className="font-normal text-muted-foreground">(Tùy chọn)</span>
                </Label>
                <Textarea
                  id="description"
                  rows={2}
                  {...register('description')}
                  placeholder="Mô tả phạm vi trách nhiệm của vai trò này..."
                  className="bg-background text-xs resize-none"
                  disabled={isSubmitting}
                />
                {errors.description && (
                  <p className="text-[11px] text-destructive">
                    {errors.description.message}
                  </p>
                )}
              </div>
            </div>

            {/* Section 2: Permissions Selection */}
            <div className="space-y-3 rounded-xl border border-border/70 bg-muted/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-3.5 text-primary" />
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                    2. Cấp quyền ban đầu
                  </h3>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                    {selectedPermissionIds.length}/{allPermissions.length}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAllPermissions}
                    disabled={
                      isSubmitting ||
                      selectedPermissionIds.length === allPermissions.length
                    }
                    className="h-7 px-2 text-[11px] bg-background"
                  >
                    Chọn tất cả
                  </Button>
                  {selectedPermissionIds.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleClearAllPermissions}
                      disabled={isSubmitting}
                      className="h-7 px-2 text-[11px] text-muted-foreground hover:text-destructive"
                    >
                      Bỏ chọn
                    </Button>
                  )}
                </div>
              </div>

              {/* Search permission */}
              <div className="relative">
                <Search className="pointer-events-none size-3.5 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  placeholder="Tìm nhanh quyền theo tên, nhóm hoặc mã (VD: request, user)..."
                  className="h-8.5 bg-background ps-8 pe-8 text-xs"
                />
                {permSearch && (
                  <button
                    type="button"
                    onClick={() => setPermSearch('')}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Xóa tìm kiếm"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-3.5 max-h-64 overflow-y-auto pr-1">
                {moduleEntries.length === 0 ? (
                  <div className="rounded-lg border border-dashed bg-background p-6 text-center text-xs text-muted-foreground">
                    Không tìm thấy quyền nào khớp với từ khóa &ldquo;{permSearch}&rdquo;.
                  </div>
                ) : (
                  moduleEntries.map(([moduleName, perms]) => {
                    const selectedInMod = perms.filter((p) =>
                      selectedPermissionIds.includes(String(p.id)),
                    ).length;
                    const allModSelected = selectedInMod === perms.length;

                    return (
                      <div
                        key={moduleName}
                        className="rounded-lg border border-border/70 bg-background p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-1.5">
                          <h4 className="text-[11px] font-semibold text-primary uppercase tracking-wide">
                            {getModuleLabel(moduleName)}{' '}
                            <span className="font-mono text-muted-foreground font-normal">
                              ({selectedInMod}/{perms.length})
                            </span>
                          </h4>
                          <button
                            type="button"
                            onClick={() => toggleModulePermissions(perms)}
                            className="text-[11px] font-medium text-muted-foreground hover:text-primary cursor-pointer"
                          >
                            {allModSelected ? 'Bỏ chọn nhóm' : 'Chọn cả nhóm'}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {perms.map((p) => {
                            const pIdStr = String(p.id);
                            const isChecked =
                              selectedPermissionIds.includes(pIdStr);
                            return (
                              <label
                                key={pIdStr}
                                className={`flex items-start gap-2 p-2 rounded-lg border transition-colors cursor-pointer text-xs ${
                                  isChecked
                                    ? 'border-primary/40 bg-primary/5'
                                    : 'border-transparent hover:bg-muted/50'
                                }`}
                              >
                                <Checkbox
                                  checked={isChecked}
                                  onCheckedChange={() => togglePermission(pIdStr)}
                                  className="mt-0.5"
                                />
                                <div className="flex flex-col min-w-0">
                                  <span className="font-medium text-foreground leading-snug">
                                    {getPermissionTitle(p)}
                                  </span>
                                  <span className="text-[10px] font-mono text-muted-foreground truncate">
                                    {p.code}
                                  </span>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </DialogBody>

          <DialogFooter className="flex items-center justify-end gap-2 border-t border-border/70 bg-muted/20 px-6 py-3.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleClose(false)}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="gap-1.5 font-medium"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Đang tạo...
                </>
              ) : (
                <>
                  <ShieldPlus className="size-3.5" />
                  Tạo vai trò
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

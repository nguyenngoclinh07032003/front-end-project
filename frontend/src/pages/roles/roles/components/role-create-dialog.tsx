import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, ShieldPlus } from 'lucide-react';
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

export function RoleCreateDialog({
  open,
  onOpenChange,
  allPermissions,
  onSuccess,
}: Props) {
  const [errorMsg, setErrorMsg] = useState('');
  const createRole = useCreateRole();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    setError,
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

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      reset();
      setErrorMsg('');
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

    const acc: Record<string, PermissionItem[]> = {};
    for (const p of allPermissions) {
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
  }, [allPermissions]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-2 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <ShieldPlus className="size-5 text-primary" />
            Tạo vai trò mới
          </DialogTitle>
          <DialogDescription>
            Định nghĩa vai trò mới và phân quyền hạn ban đầu.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col flex-1 overflow-hidden"
        >
          <DialogBody className="space-y-4 p-6 overflow-y-auto flex-1 text-xs">
            {errorMsg && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              {/* Role Code */}
              <div className="space-y-1.5">
                <Label htmlFor="role_code" className="text-xs font-semibold">
                  Mã vai trò <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="role_code"
                  {...register('role_code')}
                  placeholder="VD: KE_TOAN, QUAN_KHO"
                  className="font-mono uppercase text-xs"
                />
                <p className="text-[11px] text-muted-foreground">
                  Chữ in hoa, số, &quot;_&quot; (2-40 ký tự), bắt đầu bằng chữ.
                </p>
                {errors.role_code && (
                  <p className="text-xs text-destructive">
                    {errors.role_code.message}
                  </p>
                )}
              </div>

              {/* Role Name */}
              <div className="space-y-1.5">
                <Label htmlFor="role_name" className="text-xs font-semibold">
                  Tên hiển thị <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="role_name"
                  {...register('role_name')}
                  placeholder="VD: Kế toán, Quản lý kho"
                  className="text-xs"
                />
                {errors.role_name && (
                  <p className="text-xs text-destructive">
                    {errors.role_name.message}
                  </p>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-semibold">
                Mô tả vai trò
              </Label>
              <Input
                id="description"
                {...register('description')}
                placeholder="Mô tả trách nhiệm của vai trò..."
                className="text-xs"
              />
              {errors.description && (
                <p className="text-xs text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>

            {/* Permissions Selection */}
            <div className="space-y-2 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">
                  Cấp quyền ban đầu ({selectedPermissionIds.length} đã chọn)
                </Label>
              </div>

              <div className="space-y-4 max-h-64 overflow-y-auto pr-2 border rounded-md p-3">
                {Object.entries(permissionsByModule).map(
                  ([moduleName, perms]) => (
                    <div key={moduleName} className="space-y-1.5">
                      <h4 className="text-xs font-semibold text-primary uppercase tracking-wide">
                        {getModuleLabel(moduleName)}
                      </h4>
                      <div className="grid grid-cols-2 gap-2">
                        {perms.map((p) => {
                          const pIdStr = String(p.id);
                          const isChecked =
                            selectedPermissionIds.includes(pIdStr);
                          return (
                            <label
                              key={pIdStr}
                              className="flex items-start gap-2 p-1.5 rounded hover:bg-muted/50 cursor-pointer text-xs"
                            >
                              <Checkbox
                                checked={isChecked}
                                onCheckedChange={() => togglePermission(pIdStr)}
                              />
                              <div className="flex flex-col">
                                <span className="font-medium text-foreground">
                                  {getPermissionTitle(p)}
                                </span>
                                <span className="text-[11px] font-mono text-muted-foreground">
                                  {p.code}
                                </span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>
          </DialogBody>

          <DialogFooter className="p-4 border-t border-border bg-muted/20">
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
              className="flex items-center gap-1.5"
            >
              {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
              Tạo vai trò
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

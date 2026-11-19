import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Edit3, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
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
  UpdateRoleFormSchema,
  UpdateRoleFormValues,
} from '@/schemas/role.schemas';
import { RoleDetail } from '../types';
import { useUpdateRole } from '../api';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: RoleDetail | null;
  onSuccess?: () => void;
}

export function RoleEditDialog({
  open,
  onOpenChange,
  role,
  onSuccess,
}: Props) {
  const [errorMsg, setErrorMsg] = useState('');
  const updateRole = useUpdateRole();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateRoleFormValues>({
    resolver: zodResolver(UpdateRoleFormSchema),
    defaultValues: {
      role_name: '',
      description: '',
    },
  });

  const currentRoleName =
    (role as any)?.role_name || (role as any)?.name || '';
  const currentRoleCode =
    (role as any)?.role_code || (role as any)?.code || '';
  const currentDescription = role?.description || '';

  useEffect(() => {
    if (role && open) {
      reset({
        role_name: currentRoleName,
        description: currentDescription,
      });
      setErrorMsg('');
    }
  }, [role, open, reset, currentRoleName, currentDescription]);

  if (!role) return null;

  const onSubmit = async (values: UpdateRoleFormValues) => {
    setErrorMsg('');

    const payload: UpdateRoleFormValues = {};
    let hasChanges = false;

    if (values.role_name && values.role_name.trim() !== currentRoleName) {
      payload.role_name = values.role_name.trim();
      hasChanges = true;
    }

    const trimmedDesc = (values.description || '').trim();
    if (trimmedDesc !== currentDescription) {
      payload.description = trimmedDesc || null;
      hasChanges = true;
    }

    if (!hasChanges) {
      toast.info('Không có thay đổi nào.');
      onOpenChange(false);
      return;
    }

    try {
      await updateRole.mutateAsync({ id: role.id, dto: payload });
      toast.success(
        `Đã cập nhật vai trò "${payload.role_name || currentRoleName}" thành công!`,
      );
      onSuccess?.();
      onOpenChange(false);
    } catch (e) {
      const parsed = parseApiError(e, 'Có lỗi xảy ra khi cập nhật vai trò.');
      if (parsed.errors) {
        Object.entries(parsed.errors).forEach(([field, message]) => {
          setError(field as any, { message });
        });
      }
      setErrorMsg(parsed.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit3 className="size-5 text-primary" />
            Chỉnh sửa vai trò
          </DialogTitle>
          <DialogDescription>
            Cập nhật tên hiển thị và mô tả cho vai trò{' '}
            <strong className="text-foreground">{currentRoleCode}</strong>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogBody className="space-y-4 py-4 text-xs">
            {errorMsg && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Mã vai trò</Label>
              <Input
                value={currentRoleCode}
                disabled
                className="bg-muted font-mono uppercase text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Mã vai trò không thể thay đổi sau khi tạo.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="role_name" className="text-xs font-semibold">
                Tên hiển thị <span className="text-destructive">*</span>
              </Label>
              <Input
                id="role_name"
                {...register('role_name')}
                placeholder="Tên hiển thị của vai trò"
                className="text-xs"
              />
              {errors.role_name && (
                <p className="text-xs text-destructive">
                  {errors.role_name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-semibold">
                Mô tả
              </Label>
              <Input
                id="description"
                {...register('description')}
                placeholder="Mô tả vai trò..."
                className="text-xs"
              />
              {errors.description && (
                <p className="text-xs text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>
          </DialogBody>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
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
              Xác nhận & Lưu
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

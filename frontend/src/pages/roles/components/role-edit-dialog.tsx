import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Edit3, Loader2, Save } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  UpdateRoleFormSchema,
  UpdateRoleFormValues,
} from '@/schemas/role.schemas';
import { useUpdateRole } from '../api';
import { RoleDetail } from '../types';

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
      <DialogContent className="max-w-md flex flex-col max-h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/60 shrink-0">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Edit3 className="size-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-bold text-foreground">
                Chỉnh sửa vai trò
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                Cập nhật tên hiển thị và mô tả cho vai trò{' '}
                <strong className="font-mono text-foreground">
                  @{currentRoleCode}
                </strong>
                .
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col flex-1 min-h-0"
        >
          <DialogBody className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs">
            {errorMsg && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Mã vai trò</Label>
                <Input
                  value={currentRoleCode}
                  disabled
                  className="bg-muted font-mono text-xs h-9"
                />
                <p className="text-[11px] text-muted-foreground">
                  Mã vai trò cố định và không thể thay đổi sau khi tạo.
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
                  className="text-xs h-9 bg-background"
                  autoFocus
                />
                {errors.role_name && (
                  <p className="text-[11px] text-destructive">
                    {errors.role_name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="description" className="text-xs font-semibold">
                  Mô tả vai trò
                </Label>
                <Textarea
                  id="description"
                  {...register('description')}
                  rows={3}
                  placeholder="Mô tả ngắn gọn nhiệm vụ và phạm vi quyền hạn của vai trò..."
                  className="text-xs bg-background resize-none"
                />
                {errors.description && (
                  <p className="text-[11px] text-destructive">
                    {errors.description.message}
                  </p>
                )}
              </div>
            </div>
          </DialogBody>

          <DialogFooter className="px-6 py-3.5 border-t border-border/60 bg-muted/20 shrink-0 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="h-9 text-xs"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              className="h-9 text-xs gap-1.5"
            >
              {isSubmitting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              Lưu thay đổi
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

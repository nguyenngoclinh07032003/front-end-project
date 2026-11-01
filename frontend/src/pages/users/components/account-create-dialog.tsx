import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { isAxiosError } from 'axios';
import { Check, Loader2, UserPlus } from 'lucide-react';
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
import { useCreateInternalAccount } from '../api/accounts.mutations';
import {
  internalAccountSchema,
  type InternalAccountForm,
} from '../internal-account-schema';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const fields = [
  {
    name: 'username',
    label: 'Tên đăng nhập',
    type: 'text',
    autoComplete: 'off',
  },
  {
    name: 'password',
    label: 'Mật khẩu',
    type: 'password',
    autoComplete: 'new-password',
  },
  {
    name: 'confirm_password',
    label: 'Xác nhận mật khẩu',
    type: 'password',
    autoComplete: 'new-password',
  },
  { name: 'full_name', label: 'Họ và tên', type: 'text', autoComplete: 'name' },
  { name: 'phone', label: 'Số điện thoại', type: 'tel', autoComplete: 'tel' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  {
    name: 'address',
    label: 'Địa chỉ',
    type: 'text',
    autoComplete: 'street-address',
  },
] as const;

export function AccountCreateDialog({ open, onOpenChange, onSuccess }: Props) {
  const [errorMsg, setErrorMsg] = useState('');
  const createAccount = useCreateInternalAccount();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InternalAccountForm>({
    resolver: zodResolver(internalAccountSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
      confirm_password: '',
      full_name: '',
      phone: '',
      address: '',
      role: 'TECHNICIAN',
    },
  });

  const handleOpenChange = (next: boolean) => {
    if (isSubmitting) return;
    if (!next) {
      reset();
      setErrorMsg('');
    }
    onOpenChange(next);
  };

  const onSubmit = async (values: InternalAccountForm) => {
    setErrorMsg('');
    try {
      await createAccount.mutateAsync(values);
      toast.success('Đã tạo tài khoản nội bộ.');
      reset();
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      setErrorMsg(
        parseApiError(error, 'Không thể tạo tài khoản. Vui lòng thử lại.')
          .message,
      );
      if (isAxiosError(error)) {
        const issues: unknown = error.response?.data?.errors;
        if (Array.isArray(issues)) {
          for (const issue of issues) {
            if (
              issue &&
              typeof issue.field === 'string' &&
              typeof issue.message === 'string' &&
              (fields.some((field) => field.name === issue.field) ||
                issue.field === 'role')
            ) {
              setError(issue.field as keyof InternalAccountForm, {
                type: 'server',
                message: issue.message,
              });
            }
          }
        }
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="size-4" />
            Tạo tài khoản người dùng mới
          </DialogTitle>
          <DialogDescription>
            Tài khoản được tạo trên máy chủ. Các trường có dấu * là bắt buộc.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogBody className="grid grid-cols-2 gap-4">
            {errorMsg && (
              <p role="alert" className="col-span-2 text-sm text-destructive">
                {errorMsg}
              </p>
            )}
            {fields.map((field) => (
              <div
                key={field.name}
                className={
                  ['username', 'full_name', 'address'].includes(field.name)
                    ? 'col-span-2 space-y-2'
                    : 'col-span-2 sm:col-span-1 space-y-2'
                }
              >
                <Label htmlFor={`internal-account-${field.name}`}>
                  {field.label}
                  {field.name !== 'address' ? ' *' : ''}
                </Label>
                <Input
                  id={`internal-account-${field.name}`}
                  type={field.type}
                  autoComplete={field.autoComplete}
                  {...register(field.name)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors[field.name])}
                />
                {errors[field.name] && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors[field.name]?.message}
                  </p>
                )}
              </div>
            ))}
            <div className="col-span-2 space-y-2">
              <Label htmlFor="internal-account-role">Vai trò *</Label>
              <select
                id="internal-account-role"
                {...register('role')}
                disabled={isSubmitting}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="TECHNICIAN">Kỹ thuật viên</option>
                <option value="OFFICE_STAFF">Nhân viên văn phòng</option>
                <option value="MANAGER">Quản lý</option>
                <option value="ADMIN">Quản trị viên</option>
              </select>
              {errors.role && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.role.message}
                </p>
              )}
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => handleOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Check className="size-4" />
              )}
              Lưu tài khoản
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

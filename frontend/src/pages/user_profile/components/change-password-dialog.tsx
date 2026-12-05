import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Check, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { changePasswordSchema, ChangePasswordFormValues } from '../schemas';
import { useChangePassword } from '../api';

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChangePasswordDialog({
  open,
  onOpenChange,
}: ChangePasswordDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { mutateAsync: changePassword } = useChangePassword();

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema) as any,
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setIsSubmitting(true);
    setServerError(null);

    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });

      toast.success('Đổi mật khẩu thành công! Vui lòng đăng nhập lại.');
      form.reset();
      onOpenChange(false);
    } catch (err: any) {
      const status = err?.response?.status;
      const parsed = parseApiError(err);

      if (status === 429) {
        setServerError('Bạn đã thao tác quá nhiều lần. Thử lại sau một phút.');
      } else if (parsed.code === 'INVALID_CURRENT_PASSWORD' || status === 401) {
        setServerError('Mật khẩu hiện tại không đúng.');
      } else {
        setServerError(parsed.message || 'Không thể đổi mật khẩu. Vui lòng thử lại sau.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const newPasswordValue = form.watch('newPassword') || '';
  const passwordRules = [
    { label: 'Ít nhất 8 ký tự', ok: newPasswordValue.length >= 8 },
    { label: 'Có chữ hoa (A-Z)', ok: /[A-Z]/.test(newPasswordValue) },
    { label: 'Có chữ thường (a-z)', ok: /[a-z]/.test(newPasswordValue) },
    { label: 'Có chữ số (0-9)', ok: /[0-9]/.test(newPasswordValue) },
  ];

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      form.reset();
      setServerError(null);
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <KeyRound className="size-5 text-primary" />
            Đổi mật khẩu
          </DialogTitle>
          <DialogDescription>
            Nhập mật khẩu hiện tại và mật khẩu mới để tăng cường bảo mật.
          </DialogDescription>
        </DialogHeader>

        {/* Warning Alert BEFORE Submitting */}
        <Alert variant="warning" className="border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30">
          <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="text-amber-800 dark:text-amber-300 font-semibold text-xs">
            Lưu ý quan trọng
          </AlertTitle>
          <AlertDescription className="text-xs text-amber-700 dark:text-amber-400">
            Mọi phiên đăng nhập sẽ bị huỷ sau khi đổi mật khẩu. Bạn cần đăng nhập lại.
          </AlertDescription>
        </Alert>

        {serverError && (
          <Alert variant="destructive" className="py-2.5">
            <AlertDescription className="text-xs font-medium">
              {serverError}
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="currentPassword">Mật khẩu hiện tại</Label>
            <div className="relative">
              <Input
                id="currentPassword"
                type={showCurrent ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Nhập mật khẩu hiện tại"
                className="pe-9"
                {...form.register('currentPassword')}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute inset-y-0 end-0 px-2.5 flex items-center text-muted-foreground hover:text-foreground cursor-pointer"
                title={showCurrent ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {form.formState.errors.currentPassword && (
              <p className="text-xs text-destructive">
                {form.formState.errors.currentPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="newPassword">Mật khẩu mới (8–64 ký tự)</Label>
            <div className="relative">
              <Input
                id="newPassword"
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Nhập mật khẩu mới"
                className="pe-9"
                {...form.register('newPassword')}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowNew((v) => !v)}
                className="absolute inset-y-0 end-0 px-2.5 flex items-center text-muted-foreground hover:text-foreground cursor-pointer"
                title={showNew ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {newPasswordValue.length > 0 && (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {passwordRules.map((rule) => (
                  <div
                    key={rule.label}
                    className={`flex items-center gap-1.5 text-[11px] ${
                      rule.ok
                        ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                        : 'text-muted-foreground'
                    }`}
                  >
                    <Check
                      className={`size-3 shrink-0 ${
                        rule.ok ? 'opacity-100' : 'opacity-30'
                      }`}
                    />
                    <span>{rule.label}</span>
                  </div>
                ))}
              </div>
            )}
            {form.formState.errors.newPassword && (
              <p className="text-xs text-destructive">
                {form.formState.errors.newPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Xác nhận mật khẩu mới</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu mới"
                className="pe-9"
                {...form.register('confirmPassword')}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute inset-y-0 end-0 px-2.5 flex items-center text-muted-foreground hover:text-foreground cursor-pointer"
                title={showConfirm ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {form.formState.errors.confirmPassword && (
              <p className="text-xs text-destructive">
                {form.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleClose(false)}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin mr-2" />}
              Cập nhật mật khẩu
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

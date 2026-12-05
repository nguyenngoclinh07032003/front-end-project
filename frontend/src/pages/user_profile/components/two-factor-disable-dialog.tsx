import { useState } from 'react';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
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
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  ShieldOff,
} from 'lucide-react';
import { extractApiErrorMessage } from '@/lib/api-error';
import { toast } from 'sonner';
import { useDisableTwoFactor } from '../api';

interface TwoFactorDisableDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function TwoFactorDisableDialog({
  open,
  onOpenChange,
  onSuccess,
}: TwoFactorDisableDialogProps) {
  const { mutateAsync: disable2fa } = useDisableTwoFactor();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleClose = () => {
    setPassword('');
    setCode('');
    setErrorMessage(null);
    onOpenChange(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || !code.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await disable2fa({
        password: password.trim(),
        code: code.trim(),
      });

      toast.success('Đã tắt xác thực hai lớp (2FA) thành công.');
      handleClose();
      onSuccess?.();
    } catch (err: any) {
      console.error('Disable 2FA error:', err);
      const status = err?.response?.status;

      if (status === 401 || status === 422) {
        setErrorMessage(
          extractApiErrorMessage(err, 'Mật khẩu hoặc mã xác thực không chính xác.'),
        );
      } else {
        setErrorMessage(
          extractApiErrorMessage(err, 'Không thể tắt xác thực hai lớp. Vui lòng thử lại sau.'),
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold text-destructive">
            <ShieldOff className="size-5" />
            Tắt xác thực hai lớp (2FA)
          </DialogTitle>
          <DialogDescription className="text-xs">
            Để đảm bảo an toàn, vui lòng nhập cả mật khẩu đăng nhập hiện tại và mã xác thực 2FA.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <Alert variant="destructive" appearance="light">
            <AlertIcon>
              <AlertCircle />
            </AlertIcon>
            <AlertTitle>{errorMessage}</AlertTitle>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Field 1: Current Password */}
          <div className="space-y-1.5">
            <Label htmlFor="disable-2fa-password" className="text-xs font-semibold">
              Mật khẩu đăng nhập
            </Label>
            <div className="relative">
              <Input
                id="disable-2fa-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Nhập mật khẩu hiện tại"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={isSubmitting}
                autoFocus
              />
              <Button
                type="button"
                variant="ghost"
                mode="icon"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
              >
                {showPassword ? (
                  <EyeOff className="size-4 text-muted-foreground" />
                ) : (
                  <Eye className="size-4 text-muted-foreground" />
                )}
              </Button>
            </div>
          </div>

          {/* Field 2: 2FA Code (TOTP or Recovery Code) */}
          <div className="space-y-1.5">
            <Label htmlFor="disable-2fa-code" className="text-xs font-semibold">
              Mã xác thực hiện tại (hoặc mã khôi phục)
            </Label>
            <Input
              id="disable-2fa-code"
              type="text"
              placeholder="Nhập mã 6 số hoặc mã ABCD-EFGHJK"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              className="font-mono text-center tracking-wider"
              disabled={isSubmitting}
            />
            <p className="text-[11px] text-muted-foreground">
              Nhận mã 6 số từ ứng dụng xác thực hoặc một mã khôi phục chưa sử dụng.
            </p>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={isSubmitting || !password.trim() || !code.trim()}
              className="gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Đang tắt...
                </>
              ) : (
                'Xác nhận tắt 2FA'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

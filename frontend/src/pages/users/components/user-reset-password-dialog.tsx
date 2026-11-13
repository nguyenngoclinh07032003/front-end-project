import { useState } from 'react';
import { parseApiError } from '@/lib/api-error';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  KeyRound,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  Wand2,
  ShieldAlert,
  Copy,
  Check,
} from 'lucide-react';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { UserListItem } from '../types';
import { resetPasswordSchema } from '../schemas';
import { useResetUserPassword } from '../api';

interface Props {
  user: UserListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  isSelf?: boolean;
}

function generateStrongPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*()_+-=';
  const all = upper + lower + digits + symbols;

  let pwd = '';
  pwd += upper[Math.floor(Math.random() * upper.length)];
  pwd += lower[Math.floor(Math.random() * lower.length)];
  pwd += digits[Math.floor(Math.random() * digits.length)];
  pwd += symbols[Math.floor(Math.random() * symbols.length)];

  for (let i = 4; i < 14; i++) {
    pwd += all[Math.floor(Math.random() * all.length)];
  }

  return pwd
    .split('')
    .sort(() => 0.5 - Math.random())
    .join('');
}

export function UserResetPasswordDialog({
  user,
  open,
  onOpenChange,
  onSuccess,
  isSelf,
}: Props) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const resetMutation = useResetUserPassword();
  const isSubmitting = resetMutation.isPending;
  const [errorMsg, setErrorMsg] = useState('');
  const [successData, setSuccessData] = useState<{
    revokedSessions: number;
    newPassword: string;
  } | null>(null);

  const { isCopied, copyToClipboard } = useCopyToClipboard({
    onCopy: () => toast.success('Đã sao chép mật khẩu mới vào bộ nhớ tạm'),
  });

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      setPassword('');
      setShowPassword(false);
      setErrorMsg('');
      setSuccessData(null);
    }
    onOpenChange(newOpen);
  };

  const handleReset = async () => {
    if (!user) return;
    if (isSelf) {
      toast.error('Bạn không thể tự đặt lại mật khẩu của chính mình tại đây.');
      return;
    }

    const parseResult = resetPasswordSchema.safeParse({ password });
    if (!parseResult.success) {
      setErrorMsg(parseResult.error.issues[0]?.message || 'Mật khẩu không hợp lệ');
      return;
    }

    setErrorMsg('');

    try {
      const response = await resetMutation.mutateAsync({
        id: user.id,
        password,
      });

      toast.success(
        `Đã đặt lại mật khẩu cho ${user.username}. Đã thu hồi ${response.revokedSessions} phiên đăng nhập.`,
      );
      setSuccessData({
        revokedSessions: response.revokedSessions,
        newPassword: password,
      });
      onSuccess?.();
    } catch (e) {
      setErrorMsg(
        parseApiError(e, 'Có lỗi xảy ra khi đặt lại mật khẩu.').message,
      );
    }
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-primary" />
            Đặt lại mật khẩu nhân viên
          </DialogTitle>
          <DialogDescription>
            Cấp mật khẩu mới cho tài khoản{' '}
            <strong className="text-foreground">{user.fullName}</strong> (@{user.username}).
          </DialogDescription>
        </DialogHeader>

        {successData ? (
          <DialogBody className="space-y-4 py-2">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 flex flex-col gap-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Check className="size-5 text-emerald-500 shrink-0" />
                Đặt lại mật khẩu thành công!
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Đã thu hồi <strong>{successData.revokedSessions}</strong> phiên đăng nhập (người dùng đã bị đăng xuất khỏi tất cả thiết bị). Hãy sao chép mật khẩu mới dưới đây để bàn giao cho nhân viên.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-muted/40 border border-border flex flex-col gap-2">
              <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">
                Mật khẩu mới
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-base text-primary tracking-wider select-all">
                  {successData.newPassword}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyToClipboard(successData.newPassword)}
                  className="gap-1.5 h-8 text-xs shrink-0"
                >
                  {isCopied ? (
                    <Check className="size-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  {isCopied ? 'Đã chép' : 'Sao chép'}
                </Button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={() => handleClose(false)}>Đóng</Button>
            </div>
          </DialogBody>
        ) : (
          <>
            <DialogBody className="space-y-4 py-2">
              {/* 3 effects notification */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-xs flex flex-col gap-2">
                <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
                  <ShieldAlert className="size-4 text-amber-500 shrink-0" />
                  Ba tác vụ sau sẽ có hiệu lực đồng thời:
                </div>
                <ol className="list-decimal list-inside space-y-1 text-muted-foreground leading-relaxed">
                  <li>Mật khẩu nhân viên sẽ được cập nhật thành chuỗi vừa nhập.</li>
                  <li>Nhân viên <strong>bắt buộc phải đổi mật khẩu</strong> ở lần đăng nhập tiếp theo.</li>
                  <li><strong>Tất cả phiên đăng nhập</strong> trên mọi thiết bị sẽ bị thu hồi ngay lập tức.</li>
                </ol>
              </div>

              {/* Password Input */}
              <div className="flex flex-col gap-1.5 p-3.5 rounded-xl bg-muted/20 border border-border">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold uppercase tracking-wider">
                    Mật khẩu mới <span className="text-destructive">*</span>
                  </Label>
                  <button
                    type="button"
                    onClick={() => setPassword(generateStrongPassword())}
                    className="text-[11px] text-primary hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Wand2 className="size-3" /> Tạo ngẫu nhiên
                  </button>
                </div>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Nhập ít nhất 12 ký tự"
                    className="font-mono text-xs h-9 pe-10 bg-background"
                    disabled={isSubmitting}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute end-1 top-1/2 -translate-y-1/2 p-2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="size-3.5" />
                    ) : (
                      <Eye className="size-3.5" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">Tối thiểu 12 ký tự</span>
                  <span
                    className={`font-mono font-medium ${
                      password.length >= 12
                        ? 'text-emerald-500'
                        : password.length > 0
                        ? 'text-amber-500'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {password.length}/12 ký tự
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </DialogBody>

            <DialogFooter className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => handleClose(false)}
                disabled={isSubmitting}
              >
                Hủy
              </Button>
              <Button
                onClick={handleReset}
                disabled={isSubmitting || password.length < 12}
                className="gap-1.5"
              >
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                Xác nhận đặt lại
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  KeyRound,
  Loader2,
  Mail,
  Shield,
  ShieldCheck,
  ShieldOff,
  Smartphone,
} from 'lucide-react';
import { useTwoFactorStatus } from '../api';
import { UserProfileResponse } from '../types';
import { ChangePasswordDialog } from './change-password-dialog';
import { EmailVerificationDialog } from './email-verification-dialog';
import { TwoFactorDisableDialog } from './two-factor-disable-dialog';
import { TwoFactorSetupDialog } from './two-factor-setup-dialog';
import { EmailVerifiedBadge } from './user-status-badge';

interface SecurityCardProps {
  user: UserProfileResponse;
  className?: string;
}

export function SecurityCard({
  user,
  className,
}: SecurityCardProps) {
  // Password and Email dialogs
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);

  // 2FA state & dialogs
  const { data: twoFactorStatus, isLoading: is2faLoading } = useTwoFactorStatus();
  const [setup2faDialogOpen, setSetup2faDialogOpen] = useState(false);
  const [disable2faDialogOpen, setDisable2faDialogOpen] = useState(false);
  const [show2faHelp, setShow2faHelp] = useState(false);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <>
      <Card className={cn('border border-border shadow-xs flex flex-col', className)}>
        <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border/60">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Shield className="size-4 text-primary" />
            Bảo mật tài khoản
          </CardTitle>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 text-success" />
            <span>Được bảo vệ</span>
          </div>
        </CardHeader>

        <CardContent className="pt-4 flex-1 flex flex-col justify-between space-y-4">
          <div className="divide-y divide-border/40 space-y-3">
            {/* Section 1: Password */}
            <div className="flex items-center justify-between pt-1 pb-3 gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <KeyRound className="size-4 text-muted-foreground" />
                  <span className="text-sm font-semibold text-foreground">
                    Mật khẩu đăng nhập
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  •••••••••••• (Cập nhật định kỳ để bảo vệ tài khoản)
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPasswordDialogOpen(true)}
                className="shrink-0 cursor-pointer h-8 text-xs"
              >
                Đổi mật khẩu
              </Button>
            </div>

            {/* Section 2: Email Verification */}
            <div className="flex items-center justify-between pt-3 pb-3 gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Mail className="size-4 text-muted-foreground" />
                  <span className="text-sm font-semibold text-foreground">
                    Địa chỉ Email
                  </span>
                </div>
                <p className="text-xs text-muted-foreground font-mono">
                  {user.email}
                </p>
              </div>
              <div className="shrink-0">
                <EmailVerifiedBadge
                  verified={user.emailVerified}
                  onVerifyClick={() => setEmailDialogOpen(true)}
                  canVerify={true}
                />
              </div>
            </div>

            {/* Section 3: Two-Factor Authentication (2FA) */}
            <div className="pt-3 pb-1 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Shield className="size-4 text-muted-foreground" />
                    <span className="text-sm font-semibold text-foreground">
                      Xác thực hai lớp (2FA)
                    </span>
                    {is2faLoading ? (
                      <Loader2 className="size-3 animate-spin text-muted-foreground" />
                    ) : twoFactorStatus?.enabled ? (
                      <Badge
                        variant="outline"
                        className="bg-success/15 text-success border-success/30 text-[11px] font-semibold gap-1 px-1.5 py-0.5"
                      >
                        <CheckCircle2 className="size-3" />
                        Đang bật từ {formatDate(twoFactorStatus.enabledAt)}
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-[11px] text-muted-foreground"
                      >
                        Chưa bật
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {twoFactorStatus?.enabled
                      ? `Bảo vệ qua ứng dụng TOTP • Còn ${twoFactorStatus.remainingRecoveryCodes} mã khôi phục`
                      : 'Thêm một lớp bảo vệ khi đăng nhập bằng Google Authenticator, Authy hoặc 1Password.'}
                  </p>
                </div>

                <div className="shrink-0">
                  {twoFactorStatus?.enabled ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDisable2faDialogOpen(true)}
                      className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30 shrink-0 gap-1.5 cursor-pointer h-8"
                    >
                      <ShieldOff className="size-3.5" />
                      Tắt 2FA
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setSetup2faDialogOpen(true)}
                      className="shrink-0 gap-1.5 cursor-pointer text-xs h-8"
                    >
                      <ShieldCheck className="size-3.5" />
                      Bật 2FA
                    </Button>
                  )}
                </div>
              </div>

              {/* Warning when remaining recovery codes < 3 */}
              {twoFactorStatus?.enabled && twoFactorStatus.remainingRecoveryCodes < 3 && (
                <Alert variant="destructive" appearance="light">
                  <AlertTriangle className="size-4" />
                  <AlertTitle className="text-xs font-semibold">
                    Cảnh báo: Chỉ còn {twoFactorStatus.remainingRecoveryCodes} mã khôi phục!
                  </AlertTitle>
                  <AlertDescription className="text-xs">
                    Tắt rồi bật lại xác thực hai lớp để nhận bộ mã mới.
                  </AlertDescription>
                </Alert>
              )}

              {/* Help toggle for lost phone */}
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => setShow2faHelp(!show2faHelp)}
                  className="text-[11px] text-muted-foreground hover:text-primary inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <HelpCircle className="size-3" />
                  {show2faHelp
                    ? 'Ẩn hướng dẫn mất điện thoại'
                    : 'Mất điện thoại hoặc không mở được ứng dụng?'}
                </button>

                {show2faHelp && (
                  <div className="mt-2 rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-1.5 text-xs">
                    <p className="font-semibold text-foreground flex items-center gap-1">
                      <Smartphone className="size-3.5 text-primary" />
                      3 bước đăng nhập khi mất điện thoại:
                    </p>
                    <ol className="list-decimal list-inside space-y-1 text-muted-foreground text-[11px] leading-relaxed pl-0.5">
                      <li>
                        Đăng nhập như bình thường, ở ô nhập mã thì <strong>gõ một mã khôi phục</strong> thay vì mã 6 số.
                      </li>
                      <li>
                        Vào <strong>Hồ sơ cá nhân → Tắt 2FA</strong> (nhập mật khẩu và một mã khôi phục khác).
                      </li>
                      <li>
                        Bật lại xác thực hai lớp trên điện thoại mới.
                      </li>
                    </ol>
                    <p className="text-[10.5px] text-muted-foreground/80 italic pt-0.5">
                      Lưu ý: Hết cả mã khôi phục thì không ai gỡ được qua giao diện (kể cả admin không có nút gỡ hộ). Phải nhờ người có quyền truy cập trực tiếp vào database.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Change Password Dialog */}
      <ChangePasswordDialog
        open={passwordDialogOpen}
        onOpenChange={setPasswordDialogOpen}
      />

      {/* Email Verification Dialog */}
      <EmailVerificationDialog
        open={emailDialogOpen}
        onOpenChange={setEmailDialogOpen}
      />

      {/* 2FA Setup Dialog */}
      <TwoFactorSetupDialog
        open={setup2faDialogOpen}
        onOpenChange={setSetup2faDialogOpen}
      />

      {/* 2FA Disable Dialog */}
      <TwoFactorDisableDialog
        open={disable2faDialogOpen}
        onOpenChange={setDisable2faDialogOpen}
      />
    </>
  );
}

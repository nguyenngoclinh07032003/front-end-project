import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  KeyRound,
  Mail,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { UserProfileResponse } from '../types';
import { ChangePasswordDialog } from './change-password-dialog';
import { EmailVerificationDialog } from './email-verification-dialog';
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
            <div className="pt-3 pb-1 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Shield className="size-4 text-muted-foreground" />
                    <span className="text-sm font-semibold text-foreground">
                      Xác thực hai lớp (2FA)
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[11px] text-muted-foreground bg-muted/30"
                    >
                      Chưa hỗ trợ
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Tính năng xác thực 2 lớp (2FA) hiện chưa được hỗ trợ trên hệ thống máy chủ.
                  </p>
                </div>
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
    </>
  );
}

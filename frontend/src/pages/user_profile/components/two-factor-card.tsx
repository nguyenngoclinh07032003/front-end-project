import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  KeyRound,
  Loader2,
  Shield,
  ShieldCheck,
  ShieldOff,
  Smartphone,
} from 'lucide-react';
import { useTwoFactorStatus } from '../api';
import { cn } from '@/lib/utils';
import { TwoFactorDisableDialog } from './two-factor-disable-dialog';
import { TwoFactorSetupDialog } from './two-factor-setup-dialog';

interface TwoFactorCardProps {
  className?: string;
}

export function TwoFactorCard({ className }: TwoFactorCardProps = {}) {
  const { data: status, isLoading } = useTwoFactorStatus();
  const [setupDialogOpen, setSetupDialogOpen] = useState(false);
  const [disableDialogOpen, setDisableDialogOpen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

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
            Xác thực hai lớp (2FA)
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHelp(!showHelp)}
            className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground gap-1.5 cursor-pointer"
          >
            <HelpCircle className="size-3.5" />
            {showHelp ? 'Ẩn trợ giúp' : 'Mất điện thoại?'}
          </Button>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          {isLoading ? (
            <div className="py-6 flex items-center justify-center text-muted-foreground">
              <Loader2 className="size-5 animate-spin mr-2" />
              <span className="text-xs">Đang kiểm tra trạng thái 2FA...</span>
            </div>
          ) : status?.enabled ? (
            /* TRẠNG THÁI: ĐÃ BẬT */
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-success/30 bg-success/5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className="bg-success/15 text-success border-success/30 text-xs font-semibold gap-1 px-2 py-0.5"
                    >
                      <CheckCircle2 className="size-3.5" />
                      Đang bật từ {formatDate(status.enabledAt)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 pt-0.5">
                    <KeyRound className="size-3 text-muted-foreground" />
                    Còn <strong>{status.remainingRecoveryCodes}</strong> mã khôi phục
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDisableDialogOpen(true)}
                  className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30 shrink-0 gap-1.5 cursor-pointer"
                >
                  <ShieldOff className="size-3.5" />
                  Tắt 2FA
                </Button>
              </div>

              {/* Warning when remaining recovery codes < 3 */}
              {status.remainingRecoveryCodes < 3 && (
                <Alert variant="destructive" appearance="light">
                  <AlertTriangle className="size-4" />
                  <AlertTitle className="text-xs font-semibold">
                    Cảnh báo mã khôi phục sắp hết!
                  </AlertTitle>
                  <AlertDescription className="text-xs">
                    Chỉ còn <strong>{status.remainingRecoveryCodes}</strong> mã khôi phục. Tắt rồi bật lại xác thực hai lớp để nhận bộ mã mới.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          ) : (
            /* TRẠNG THÁI: CHƯA BẬT */
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-border/60 bg-muted/20">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    Ứng dụng xác thực (TOTP)
                  </span>
                  <Badge variant="outline" className="text-xs text-muted-foreground">
                    Chưa bật
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Thêm một lớp bảo vệ khi đăng nhập bằng Google Authenticator, Authy hoặc 1Password.
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setSetupDialogOpen(true)}
                className="shrink-0 gap-1.5 cursor-pointer text-xs"
              >
                <ShieldCheck className="size-3.5" />
                Bật 2FA
              </Button>
            </div>
          )}

          {/* Hướng dẫn khi mất điện thoại (Collapsible / Toggleable) */}
          {showHelp && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <Smartphone className="size-4 text-primary" />
                Hướng dẫn khi mất điện thoại hoặc không mở được ứng dụng:
              </div>
              <ol className="list-decimal list-inside space-y-1 text-muted-foreground leading-relaxed pl-1">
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
              <div className="pt-1 text-[11px] text-muted-foreground/80 flex items-start gap-1">
                <Info className="size-3.5 text-primary shrink-0 mt-0.5" />
                <span>
                  <strong>Lưu ý quan trọng:</strong> Nếu hết cả mã khôi phục thì không ai gỡ được qua giao diện (kể cả quản trị viên không có nút gỡ hộ). Phải nhờ người có quyền truy cập trực tiếp vào database.
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog thiết lập bật 2FA */}
      <TwoFactorSetupDialog
        open={setupDialogOpen}
        onOpenChange={setSetupDialogOpen}
      />

      {/* Dialog tắt 2FA */}
      <TwoFactorDisableDialog
        open={disableDialogOpen}
        onOpenChange={setDisableDialogOpen}
      />
    </>
  );
}

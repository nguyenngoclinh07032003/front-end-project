import { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { QRCode } from '@/components/ui/qr-code';
import { cn } from '@/lib/utils';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Clock,
  Copy,
  Download,
  KeyRound,
  Loader2,
  QrCode as QrCodeIcon,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { extractApiErrorMessage } from '@/lib/api-error';
import { toast } from 'sonner';
import { useEnableTwoFactor, useSetupTwoFactor } from '../api';
import { TwoFactorSetupResponse } from '../types';

interface TwoFactorSetupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function TwoFactorSetupDialog({
  open,
  onOpenChange,
  onSuccess,
}: TwoFactorSetupDialogProps) {
  const { mutateAsync: setup2fa } = useSetupTwoFactor();
  const { mutateAsync: enable2fa } = useEnableTwoFactor();
  // Step 1: setup/scan, Step 2: recovery codes display
  const [step, setStep] = useState<'setup' | 'recovery'>('setup');
  // Setup display mode: QR code (default) or Manual Secret Key
  const [setupMode, setSetupMode] = useState<'qr' | 'manual'>('qr');

  // Step 1 state
  const [setupData, setSetupData] = useState<TwoFactorSetupResponse | null>(null);
  const [isLoadingSetup, setIsLoadingSetup] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [verificationCode, setVerificationCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Step 2 state (Recovery codes)
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [hasConfirmedSaved, setHasConfirmedSaved] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  // Fetch setup secret & QR URI
  const initSetup = async () => {
    setIsLoadingSetup(true);
    setSetupError(null);
    setVerifyError(null);
    setVerificationCode('');
    try {
      const data = await setup2fa();
      setSetupData(data);
      setSecondsLeft(data.expiresInSeconds || 600);
    } catch (err: any) {
      const status = err?.response?.status;
      const data = err?.response?.data;
      if (status === 422 && data?.code === 'TWO_FACTOR_ALREADY_ENABLED') {
        setSetupError('Xác thực hai lớp đã được bật trên tài khoản này.');
      } else {
        setSetupError(
          extractApiErrorMessage(err, 'Không thể tạo phiên thiết lập 2FA. Vui lòng thử lại.'),
        );
      }
    } finally {
      setIsLoadingSetup(false);
    }
  };

  useEffect(() => {
    if (open) {
      setStep('setup');
      setSetupMode('qr');
      setHasConfirmedSaved(false);
      setRecoveryCodes([]);
      void initSetup();
    }
  }, [open]);

  // 10-minute setup timer
  useEffect(() => {
    if (!open || step !== 'setup' || !setupData) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setVerifyError(
            'Phiên thiết lập đã quá 10 phút và hết hạn. Vui lòng bấm Thiết lập lại để lấy mã QR mới.',
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [open, step, setupData]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Format Base32 secret into 4-char groups (e.g. JBSW Y3DP EHPK 3PXP)
  const formatSecret = (secret: string) => {
    return secret.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim();
  };

  const handleCopySecret = async () => {
    if (!setupData?.secret) return;
    try {
      await navigator.clipboard.writeText(setupData.secret.replace(/\s+/g, ''));
      setCopiedSecret(true);
      toast.success('Đã sao chép khóa bí mật vào bộ nhớ tạm.');
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      toast.error('Không thể sao chép khóa bí mật.');
    }
  };

  // Submit 6-digit TOTP code to enable 2FA
  const handleEnable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationCode.trim() || isVerifying) return;

    setIsVerifying(true);
    setVerifyError(null);

    try {
      const res = await enable2fa(verificationCode.trim());
      // Successfully enabled -> Transition immediately to Recovery Codes display
      setRecoveryCodes(res.recoveryCodes || []);
      setStep('recovery');
      toast.success('Xác thực hai lớp đã được kích hoạt thành công!');
    } catch (err: any) {
      const status = err?.response?.status;
      const data = err?.response?.data;

      if (status === 422) {
        if (data?.code === 'TWO_FACTOR_SETUP_EXPIRED') {
          setVerifyError(
            'Phiên thiết lập đã quá 10 phút. Vui lòng bấm Thiết lập lại để lấy mã QR mới.',
          );
        } else if (data?.code === 'INVALID_TWO_FACTOR_CODE') {
          setVerifyError(
            extractApiErrorMessage(
              err,
              'Mã xác thực không hợp lệ. Vui lòng kiểm tra lại thời gian trên điện thoại của bạn.',
            ),
          );
        } else {
          setVerifyError(extractApiErrorMessage(err, 'Không thể kích hoạt xác thực hai lớp.'));
        }
      } else {
        setVerifyError(
          extractApiErrorMessage(err, 'Đã có lỗi xảy ra. Vui lòng thử lại sau.'),
        );
      }
    } finally {
      setIsVerifying(false);
    }
  };

  // Copy all recovery codes to clipboard
  const handleCopyAllRecoveryCodes = async () => {
    if (!recoveryCodes.length) return;
    try {
      const text = recoveryCodes.join('\n');
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      toast.success('Đã sao chép tất cả các mã khôi phục vào bộ nhớ tạm.');
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      toast.error('Không thể sao chép mã khôi phục.');
    }
  };

  // Download recovery codes as .txt file
  const handleDownloadRecoveryCodes = () => {
    if (!recoveryCodes.length) return;
    const content = [
      '====================================================',
      'MÃ KHÔI PHỤC XÁC THỰC HAI LỚP (2FA RECOVERY CODES)',
      '====================================================',
      '',
      'LƯU Ý QUAN TRỌNG:',
      '- Đây là lần duy nhất các mã này được hiển thị.',
      '- Mỗi mã chỉ dùng được đúng 1 lần duy nhất.',
      '- Dùng mã này để đăng nhập khi bạn mất điện thoại hoặc không mở được ứng dụng xác thực.',
      '',
      'DANH SÁCH MÃ KHÔI PHỤC:',
      ...recoveryCodes.map((code, index) => `${index + 1}. ${code}`),
      '',
      `Ngày tạo: ${new Date().toLocaleString('vi-VN')}`,
      '====================================================',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inj-2fa-recovery-codes-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Đã tải tệp mã khôi phục về máy.');
  };

  // Finish setup dialog
  const handleFinish = () => {
    if (!hasConfirmedSaved) return;
    onOpenChange(false);
    onSuccess?.();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        // STRICT REQUIREMENT: In recovery step, completely block closing until user confirms saved
        if (step === 'recovery' && !hasConfirmedSaved) {
          return;
        }
        onOpenChange(isOpen);
      }}
    >
      <DialogContent
        // Block closing via backdrop or ESC during recovery codes step
        onPointerDownOutside={(e) => {
          if (step === 'recovery') e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (step === 'recovery') e.preventDefault();
        }}
        showCloseButton={step !== 'recovery'}
        className="max-w-lg max-h-[92vh] overflow-y-auto"
      >
        {step === 'setup' ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base font-semibold">
                <ShieldCheck className="size-5 text-primary" />
                Thiết lập xác thực hai lớp (TOTP)
              </DialogTitle>
              <DialogDescription className="text-xs">
                Sử dụng ứng dụng xác thực (Google Authenticator, Authy, 1Password) trên điện thoại để hoàn tất cài đặt.
              </DialogDescription>
            </DialogHeader>

            {isLoadingSetup ? (
              <div className="py-12 flex flex-col items-center justify-center space-y-3 text-muted-foreground">
                <Loader2 className="size-8 animate-spin text-primary" />
                <p className="text-sm">Đang tạo khóa bảo mật...</p>
              </div>
            ) : setupError ? (
              <div className="space-y-4 py-4">
                <Alert variant="destructive" appearance="light">
                  <AlertIcon>
                    <AlertCircle />
                  </AlertIcon>
                  <AlertTitle>{setupError}</AlertTitle>
                </Alert>
                <Button
                  variant="outline"
                  onClick={initSetup}
                  className="w-full gap-2 cursor-pointer"
                >
                  <RefreshCw className="size-4" />
                  Thử lại
                </Button>
              </div>
            ) : setupData ? (
              <div className="space-y-4 py-1">
                {/* Timer banner */}
                <div className="flex items-center justify-between py-2 px-3 bg-muted/40 rounded-lg border border-border/50 text-xs">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="size-4 text-primary" />
                    Mã hết hạn sau:
                  </span>
                  <span
                    className={`font-mono font-semibold ${
                      secondsLeft < 60 ? 'text-destructive' : 'text-foreground'
                    }`}
                  >
                    {formatCountdown(secondsLeft)}
                  </span>
                </div>

                {/* View Switcher Tabs */}
                <div className="grid grid-cols-2 p-1 bg-muted/60 rounded-lg border border-border/50">
                  <button
                    type="button"
                    onClick={() => setSetupMode('qr')}
                    className={cn(
                      'flex items-center justify-center gap-2 py-1.5 px-3 rounded-md text-xs font-medium transition-all cursor-pointer',
                      setupMode === 'qr'
                        ? 'bg-background text-foreground shadow-xs font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <QrCodeIcon className="size-3.5" />
                    Quét mã QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setSetupMode('manual')}
                    className={cn(
                      'flex items-center justify-center gap-2 py-1.5 px-3 rounded-md text-xs font-medium transition-all cursor-pointer',
                      setupMode === 'manual'
                        ? 'bg-background text-foreground shadow-xs font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <KeyRound className="size-3.5" />
                    Nhập mã thủ công
                  </button>
                </div>

                {/* Setup Mode: QR Code View */}
                {setupMode === 'qr' ? (
                  <div className="flex flex-col items-center justify-center text-center p-5 rounded-xl border border-border/60 bg-muted/20 space-y-3">
                    <div className="bg-white p-3 rounded-xl border border-border/70 shadow-xs inline-flex items-center justify-center">
                      <QRCode
                        value={setupData.otpauthUri}
                        size={176}
                      />
                    </div>
                    <div className="space-y-1 max-w-xs">
                      <p className="text-xs font-medium text-foreground">
                        Quét mã QR bằng ứng dụng xác thực
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Mở Google Authenticator hoặc Authy trên điện thoại và quét mã QR này.
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSetupMode('manual')}
                      className="text-xs text-primary hover:text-primary/90 hover:bg-primary/5 gap-1.5 h-8 font-medium cursor-pointer"
                    >
                      <KeyRound className="size-3.5" />
                      Không quét được QR? Chuyển sang nhập mã thủ công
                    </Button>
                  </div>
                ) : (
                  /* Setup Mode: Manual Key View */
                  <div className="flex flex-col p-4 rounded-xl border border-border/60 bg-muted/20 space-y-3">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-foreground">
                        Khóa thiết lập bí mật (Secret Key)
                      </p>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Mở ứng dụng Authenticator, chọn <strong>"Nhập khóa thiết lập"</strong> (Enter setup key) và dán khóa bên dưới:
                      </p>
                    </div>

                    <div className="space-y-2 p-3 rounded-lg bg-background border border-border shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-muted-foreground">
                          Khóa 32 ký tự (Base32):
                        </span>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={handleCopySecret}
                          className="h-7 gap-1.5 px-2.5 cursor-pointer text-xs font-medium"
                        >
                          {copiedSecret ? (
                            <>
                              <Check className="size-3.5 text-success" />
                              Đã chép
                            </>
                          ) : (
                            <>
                              <Copy className="size-3.5" />
                              Sao chép khóa
                            </>
                          )}
                        </Button>
                      </div>

                      <div className="p-2.5 rounded-md bg-muted/40 border border-border/50 text-center">
                        <code className="text-xs sm:text-sm font-mono font-bold tracking-wider text-primary select-all block">
                          {formatSecret(setupData.secret)}
                        </code>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                      <span>Không phân biệt chữ hoa/thường, không cần khoảng trắng</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSetupMode('qr')}
                        className="text-xs text-primary hover:text-primary/90 hover:bg-primary/5 gap-1.5 h-7 px-2 font-medium cursor-pointer"
                      >
                        <QrCodeIcon className="size-3.5" />
                        Quay lại quét QR
                      </Button>
                    </div>
                  </div>
                )}

                {secondsLeft === 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={initSetup}
                    className="w-full gap-1.5 cursor-pointer text-xs"
                  >
                    <RefreshCw className="size-3.5" />
                    Thiết lập lại (Lấy mã mới)
                  </Button>
                )}

                {verifyError && (
                  <Alert variant="destructive" appearance="light">
                    <AlertIcon>
                      <AlertCircle />
                    </AlertIcon>
                    <AlertTitle>{verifyError}</AlertTitle>
                  </Alert>
                )}

                {/* Step 2 verification input */}
                <form onSubmit={handleEnable2fa} className="space-y-2 pt-1">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="setup-totp-input"
                      className="text-xs font-semibold text-foreground flex items-center justify-between"
                    >
                      <span>Nhập mã gồm 6 chữ số từ ứng dụng:</span>
                      <span className="text-[11px] font-normal text-muted-foreground">Mã đổi mỗi 30 giây</span>
                    </label>
                    <div className="flex gap-2">
                      <Input
                        id="setup-totp-input"
                        placeholder="000 000"
                        maxLength={6}
                        value={verificationCode}
                        onChange={(e) =>
                          setVerificationCode(
                            e.target.value.replace(/\D/g, '').slice(0, 6),
                          )
                        }
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        autoFocus
                        className="font-mono text-center tracking-widest text-base font-semibold h-10"
                        disabled={isVerifying || secondsLeft === 0}
                      />
                      <Button
                        type="submit"
                        disabled={
                          isVerifying ||
                          verificationCode.length !== 6 ||
                          secondsLeft === 0
                        }
                        className="shrink-0 gap-1.5 cursor-pointer px-5 h-10"
                      >
                        {isVerifying ? (
                          <>
                            <Loader2 className="size-4 animate-spin" />
                            Đang kích hoạt...
                          </>
                        ) : (
                          'Kích hoạt'
                        )}
                      </Button>
                    </div>
                  </div>
                </form>
              </div>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isVerifying}
              >
                Hủy bỏ
              </Button>
            </DialogFooter>
          </>
        ) : (
          /* STEP 2: RECOVERY CODES DISPLAY (Mã khôi phục) */
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base font-semibold text-primary">
                <KeyRound className="size-5" />
                Mã khôi phục tài khoản (Recovery Codes)
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Lưu lại danh sách các mã dưới đây. Mỗi mã chỉ dùng được một lần duy nhất.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Critical Alert */}
              <Alert variant="destructive" appearance="light">
                <AlertIcon>
                  <AlertTriangle className="text-destructive" />
                </AlertIcon>
                <AlertDescription className="text-xs space-y-1">
                  <p className="font-semibold">
                    ⚠ ĐÂY LÀ LẦN DUY NHẤT CÁC MÃ NÀY XUẤT HIỆN!
                  </p>
                  <p>
                    Server chỉ lưu bản mã hóa một chiều. Kể cả quản trị viên cũng không thể cấp lại bộ mã này. Nếu bạn mất điện thoại, đây là con đường duy nhất để bạn truy cập lại vào tài khoản.
                  </p>
                </AlertDescription>
              </Alert>

              {/* Recovery codes grid */}
              <div className="p-3.5 rounded-xl border border-border/80 bg-muted/30">
                <div className="grid grid-cols-2 gap-2.5">
                  {recoveryCodes.map((code, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded bg-background border border-border text-xs font-mono font-bold tracking-wider text-foreground select-all"
                    >
                      <span className="text-[11px] text-muted-foreground font-normal select-none mr-2">
                        {idx + 1}.
                      </span>
                      <span>{code}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action buttons: Download & Copy All */}
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadRecoveryCodes}
                  className="flex-1 gap-1.5 cursor-pointer text-xs"
                >
                  <Download className="size-3.5" />
                  Tải về (.txt)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyAllRecoveryCodes}
                  className="flex-1 gap-1.5 cursor-pointer text-xs"
                >
                  {copiedAll ? (
                    <>
                      <Check className="size-3.5 text-success" />
                      Đã sao chép tất cả
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" />
                      Sao chép tất cả
                    </>
                  )}
                </Button>
              </div>

              {/* Required confirmation checkbox to unlock close button */}
              <div className="flex items-start space-x-2.5 p-3 rounded-lg border border-primary/20 bg-primary/5">
                <Checkbox
                  id="confirm-saved-checkbox"
                  checked={hasConfirmedSaved}
                  onCheckedChange={(checked) =>
                    setHasConfirmedSaved(Boolean(checked))
                  }
                  className="mt-0.5"
                />
                <label
                  htmlFor="confirm-saved-checkbox"
                  className="text-xs font-medium text-foreground cursor-pointer leading-relaxed"
                >
                  Tôi xác nhận đã sao chép hoặc tải về và lưu trữ các mã khôi phục này ở một nơi an toàn.
                </label>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                onClick={handleFinish}
                disabled={!hasConfirmedSaved}
                className="w-full cursor-pointer"
              >
                Hoàn tất & Đóng
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

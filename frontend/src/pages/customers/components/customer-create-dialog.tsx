import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Link as LinkIcon,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { queryKeys } from '@/lib/query-keys';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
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
  adminCustomersApi,
  CreateCustomerDto,
  CreateCustomerResponseData,
} from '../admin-customers.api';
import {
  createCustomerSchema,
  CreateCustomerFormValues,
} from '../customer-create.schema';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

function generateStrongPassword(length = 10): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const special = '@#$!';
  const all = upper + lower + digits + special;
  const required = [
    upper[Math.floor(Math.random() * upper.length)],
    lower[Math.floor(Math.random() * lower.length)],
    digits[Math.floor(Math.random() * digits.length)],
    special[Math.floor(Math.random() * special.length)],
  ];
  for (let i = required.length; i < length; i++) {
    required.push(all[Math.floor(Math.random() * all.length)]);
  }
  return required.sort(() => Math.random() - 0.5).join('');
}

function suggestUsername(fullName: string, phone: string): string {
  const ascii = fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const cleanDigits = phone.replace(/\D/g, '');
  const tail = cleanDigits.slice(-4);
  if (ascii && tail) return `${ascii.slice(0, 14)}${tail}`;
  if (ascii) return ascii.slice(0, 18);
  if (cleanDigits) return `kh${cleanDigits}`;
  return '';
}

function normalizePhoneInput(raw: string): string {
  return raw.replace(/[\s.\-()]/g, '').trim();
}

export function CustomerCreateDialog({ open, onOpenChange, onSuccess }: Props) {
  const qc = useQueryClient();

  // Form fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  // Password visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Error handling
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState('');

  // Success summary
  const [createdResult, setCreatedResult] = useState<{
    username: string;
    password: string;
    fullName: string;
    linkedExisting: boolean;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<'username' | 'password' | null>(null);

  const { isCopied, copyToClipboard } = useCopyToClipboard({
    onCopy: () => toast.success('Đã sao chép thông tin đăng nhập vào bộ nhớ tạm'),
  });

  const handleCopySingle = (field: 'username' | 'password', value: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedField(field);
    toast.success(
      field === 'username' ? 'Đã sao chép tên đăng nhập' : 'Đã sao chép mật khẩu',
    );
    setTimeout(() => setCopiedField(null), 1800);
  };

  const resetForm = () => {
    setUsername('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setFullName('');
    setPhone('');
    setAddress('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setFieldErrors({});
    setGeneralError('');
    setCreatedResult(null);
    setCopiedField(null);
  };

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm();
    }
    onOpenChange(newOpen);
  };

  const createMutation = useMutation({
    mutationFn: (dto: CreateCustomerDto) =>
      adminCustomersApi.createCustomer(dto),
  });

  const isSubmitting = createMutation.isPending;

  const handleGeneratePassword = () => {
    const generated = generateStrongPassword(10);
    setPassword(generated);
    setConfirmPassword(generated);
    setShowPassword(true);
    setShowConfirmPassword(true);
    setFieldErrors((prev) => ({
      ...prev,
      password: '',
      confirm_password: '',
    }));
  };

  const handleSuggestUsername = () => {
    const suggested = suggestUsername(fullName, phone);
    if (!suggested) {
      toast.info('Nhập họ tên hoặc số điện thoại trước để tạo tên đăng nhập gợi ý');
      return;
    }
    setUsername(suggested);
    if (fieldErrors.username) {
      setFieldErrors((prev) => ({ ...prev, username: '' }));
    }
  };

  const passwordHasMinLen = password.length >= 8 && password.length <= 64;
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError('');
    setFieldErrors({});

    const normalizedAddress = address.replace(/\s+/g, ' ').trim();
    const rawValues: CreateCustomerFormValues = {
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password,
      confirm_password: confirmPassword,
      full_name: fullName.replace(/\s+/g, ' ').trim(),
      phone: normalizePhoneInput(phone),
      address: normalizedAddress || undefined,
    };

    // 1. Client-side Zod validation
    const validation = createCustomerSchema.safeParse(rawValues);
    if (!validation.success) {
      const errors: Record<string, string> = {};
      validation.error.issues.forEach((issue) => {
        const fieldName = String(issue.path[0] || 'general');
        if (!errors[fieldName]) {
          errors[fieldName] = issue.message;
        }
      });
      setFieldErrors(errors);
      return;
    }

    // 2. Strict payload: do not send role, status, or extraneous employee fields
    const payload: CreateCustomerDto = {
      username: rawValues.username.toLowerCase(),
      email: rawValues.email,
      password: rawValues.password,
      confirm_password: rawValues.confirm_password,
      full_name: rawValues.full_name,
      phone: rawValues.phone,
      ...(rawValues.address ? { address: rawValues.address } : {}),
    };

    try {
      const res: CreateCustomerResponseData = await createMutation.mutateAsync(
        payload,
      );

      // Invalidate queries so customer list refreshes
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.customers.all }),
        qc.invalidateQueries({ queryKey: queryKeys.accounts.all }),
      ]);

      const isLinked = Boolean(res?.customer?.linked_existing);
      toast.success(
        isLinked
          ? `Đã tạo tài khoản khách hàng ${res.account.username} (Đã nối với khách hàng có sẵn từng đặt qua tổng đài)`
          : `Đã tạo tài khoản khách hàng ${res.account.username} thành công!`,
      );

      onSuccess?.();

      // Show credentials summary dialog so employee can copy credentials
      setCreatedResult({
        username: res.account.username,
        password,
        fullName: res.profile.full_name,
        linkedExisting: isLinked,
      });
    } catch (err: unknown) {
      const parsed = parseApiError(err);

      if (parsed.status === 409 || parsed.code === 'ACCOUNT_ALREADY_EXISTS') {
        setGeneralError('Tên đăng nhập hoặc email đã được sử dụng.');
      } else if (parsed.status === 403 || parsed.code === 'FORBIDDEN') {
        setGeneralError('Bạn không có quyền tạo tài khoản khách hàng.');
      } else if (parsed.errors && Object.keys(parsed.errors).length > 0) {
        setFieldErrors(parsed.errors);
        setGeneralError('Dữ liệu không hợp lệ. Vui lòng kiểm tra lại các trường đánh dấu.');
      } else {
        setGeneralError(
          parsed.message || 'Không thể tạo tài khoản khách hàng. Vui lòng thử lại.',
        );
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/70 shrink-0">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {createdResult ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <UserPlus className="size-5" />
              )}
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-semibold text-foreground">
                {createdResult
                  ? 'Tạo tài khoản khách hàng thành công'
                  : 'Tạo tài khoản khách hàng'}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
                {createdResult
                  ? 'Gửi thông tin đăng nhập dưới đây cho khách hàng để sử dụng ứng dụng ngay.'
                  : 'Tạo tài khoản đăng nhập ứng dụng cho khách hàng. Tài khoản được kích hoạt ngay mà không cần xác thực email.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {createdResult ? (
          <>
            <DialogBody className="space-y-4 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-emerald-800 dark:text-emerald-300">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Check className="size-4.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    Đã kích hoạt tài khoản cho{' '}
                    <span className="underline decoration-emerald-500/40 underline-offset-2">
                      {createdResult.fullName}
                    </span>
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Khuyến nghị khách hàng đổi mật khẩu ngay sau lần đăng nhập đầu tiên trên ứng dụng.
                </p>
              </div>

              {createdResult.linkedExisting && (
                <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/25 bg-sky-500/10 p-3.5 text-xs text-sky-800 dark:text-sky-300">
                  <LinkIcon className="mt-0.5 size-4 shrink-0 text-sky-500" />
                  <div className="leading-relaxed">
                    <strong>Đã nối với hồ sơ khách hàng có sẵn:</strong> Số điện thoại trùng với khách từng đặt qua tổng đài hotline. Toàn bộ lịch sử đơn hàng và sổ địa chỉ trước đó đã được tự động đồng bộ.
                  </div>
                </div>
              )}

              <div className="overflow-hidden rounded-xl border border-border bg-muted/30">
                <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                  <span className="text-xs text-muted-foreground">Tên đăng nhập</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-foreground">
                      {createdResult.username}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-muted-foreground hover:text-foreground"
                      onClick={() => handleCopySingle('username', createdResult.username)}
                      title="Sao chép tên đăng nhập"
                    >
                      {copiedField === 'username' ? (
                        <Check className="size-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                  <span className="text-xs text-muted-foreground">Mật khẩu ban đầu</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold tracking-wider text-primary">
                      {createdResult.password}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-muted-foreground hover:text-foreground"
                      onClick={() => handleCopySingle('password', createdResult.password)}
                      title="Sao chép mật khẩu"
                    >
                      {copiedField === 'password' ? (
                        <Check className="size-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-xs text-muted-foreground">Vai trò</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="size-3.5" />
                    Khách hàng (CUSTOMER)
                  </span>
                </div>
              </div>
            </DialogBody>

            <DialogFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-6 py-3.5 shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={resetForm}
              >
                <Plus className="size-3.5" />
                Tạo tài khoản khác
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const info = `Tài khoản HRMSS:\nTên đăng nhập: ${createdResult.username}\nMật khẩu: ${createdResult.password}\n(Vui lòng đổi mật khẩu sau khi đăng nhập)`;
                    copyToClipboard(info);
                  }}
                  className="gap-1.5 text-xs"
                >
                  {isCopied ? (
                    <Check className="size-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  {isCopied ? 'Đã sao chép' : 'Sao chép tất cả'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="text-xs"
                  onClick={() => handleClose(false)}
                >
                  Hoàn tất &amp; Đóng
                </Button>
              </div>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
            <DialogBody className="space-y-4 overflow-y-auto px-6 py-4">
              {generalError && (
                <div className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/10 p-3 text-xs text-destructive">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{generalError}</span>
                </div>
              )}

              {/* Section 1: Thông tin khách hàng */}
              <div className="space-y-3.5 rounded-xl border border-border/70 bg-muted/20 p-4">
                <div className="flex items-center gap-2 border-b border-border/60 pb-2">
                  <User className="size-3.5 text-primary" />
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                    1. Thông tin liên hệ
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Full name */}
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cust-fullname" className="text-xs font-medium">
                      Họ và tên <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="cust-fullname"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (fieldErrors.full_name) {
                          setFieldErrors((prev) => ({ ...prev, full_name: '' }));
                        }
                      }}
                      placeholder="VD: Nguyễn Văn A"
                      maxLength={200}
                      autoFocus
                      className={`h-9 bg-background text-xs ${
                        fieldErrors.full_name
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                      disabled={isSubmitting}
                    />
                    {fieldErrors.full_name && (
                      <span className="text-[11px] text-destructive">
                        {fieldErrors.full_name}
                      </span>
                    )}
                  </div>

                  {/* Phone */}
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cust-phone" className="text-xs font-medium">
                      Số điện thoại <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="cust-phone"
                        inputMode="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (fieldErrors.phone) {
                            setFieldErrors((prev) => ({ ...prev, phone: '' }));
                          }
                        }}
                        onBlur={() => setPhone((prev) => normalizePhoneInput(prev))}
                        placeholder="VD: 0912345678"
                        className={`h-9 bg-background ps-8 font-mono text-xs ${
                          fieldErrors.phone
                            ? 'border-destructive focus-visible:ring-destructive/30'
                            : ''
                        }`}
                        disabled={isSubmitting}
                      />
                    </div>
                    {fieldErrors.phone ? (
                      <span className="text-[11px] text-destructive">
                        {fieldErrors.phone}
                      </span>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">
                        9–15 chữ số, tự động nối lịch sử nếu trùng SĐT tổng đài
                      </span>
                    )}
                  </div>
                </div>

                {/* Email */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cust-email" className="text-xs font-medium">
                    Email <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="cust-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value.trim());
                        if (fieldErrors.email) {
                          setFieldErrors((prev) => ({ ...prev, email: '' }));
                        }
                      }}
                      placeholder="VD: khachhang@gmail.com"
                      className={`h-9 bg-background ps-8 text-xs ${
                        fieldErrors.email
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                      disabled={isSubmitting}
                    />
                  </div>
                  {fieldErrors.email && (
                    <span className="text-[11px] text-destructive">
                      {fieldErrors.email}
                    </span>
                  )}
                </div>

                {/* Address */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="cust-address" className="text-xs font-medium">
                      Địa chỉ{' '}
                      <span className="font-normal text-muted-foreground">
                        (Tùy chọn)
                      </span>
                    </Label>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {address.length}/500
                    </span>
                  </div>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute start-2.5 top-2.5 size-3.5 text-muted-foreground" />
                    <Textarea
                      id="cust-address"
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        if (fieldErrors.address) {
                          setFieldErrors((prev) => ({ ...prev, address: '' }));
                        }
                      }}
                      placeholder="VD: 12 Phố Huế, Hai Bà Trưng, Hà Nội"
                      maxLength={500}
                      rows={2}
                      className={`resize-none bg-background ps-8 text-xs ${
                        fieldErrors.address
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                      disabled={isSubmitting}
                    />
                  </div>
                  {fieldErrors.address && (
                    <span className="text-[11px] text-destructive">
                      {fieldErrors.address}
                    </span>
                  )}
                </div>
              </div>

              {/* Section 2: Thông tin đăng nhập */}
              <div className="space-y-3.5 rounded-xl border border-border/70 bg-muted/20 p-4">
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="size-3.5 text-primary" />
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                      2. Tài khoản đăng nhập
                    </h3>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleGeneratePassword}
                    disabled={isSubmitting}
                    className="h-6 gap-1 px-2 text-[11px] text-primary hover:bg-primary/10 hover:text-primary"
                  >
                    <RefreshCw className="size-3" />
                    Tạo mật khẩu nhanh
                  </Button>
                </div>

                {/* Username */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="cust-username" className="text-xs font-medium">
                      Tên đăng nhập <span className="text-destructive">*</span>
                    </Label>
                    <button
                      type="button"
                      onClick={handleSuggestUsername}
                      disabled={isSubmitting}
                      className="text-[11px] font-medium text-primary hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Gợi ý từ họ tên / SĐT
                    </button>
                  </div>
                  <div className="relative">
                    <User className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="cust-username"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value.replace(/\s+/g, ''));
                        if (fieldErrors.username) {
                          setFieldErrors((prev) => ({ ...prev, username: '' }));
                        }
                      }}
                      placeholder="VD: nguyenvana5678"
                      maxLength={100}
                      className={`h-9 bg-background ps-8 font-mono text-xs ${
                        fieldErrors.username
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                      disabled={isSubmitting}
                    />
                  </div>
                  {fieldErrors.username ? (
                    <span className="text-[11px] text-destructive">
                      {fieldErrors.username}
                    </span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">
                      Viết liền không dấu, tối đa 100 ký tự, không chứa &quot;@&quot;
                    </span>
                  )}
                </div>

                {/* Password & Confirm password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Password */}
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cust-password" className="text-xs font-medium">
                      Mật khẩu <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="cust-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (fieldErrors.password) {
                            setFieldErrors((prev) => ({ ...prev, password: '' }));
                          }
                        }}
                        placeholder="8–64 ký tự"
                        className={`h-9 bg-background ps-8 pe-9 font-mono text-xs ${
                          fieldErrors.password
                            ? 'border-destructive focus-visible:ring-destructive/30'
                            : ''
                        }`}
                        disabled={isSubmitting}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                        tabIndex={-1}
                        title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      >
                        {showPassword ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                      </button>
                    </div>
                    {fieldErrors.password ? (
                      <span className="text-[11px] text-destructive">
                        {fieldErrors.password}
                      </span>
                    ) : password.length > 0 ? (
                      <span
                        className={`text-[10px] ${
                          passwordHasMinLen
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {passwordHasMinLen
                          ? `Độ dài hợp lệ (${password.length} ký tự)`
                          : `Cần tối thiểu 8 ký tự (hiện tại: ${password.length})`}
                      </span>
                    ) : null}
                  </div>

                  {/* Confirm password */}
                  <div className="flex flex-col gap-1.5">
                    <Label
                      htmlFor="cust-confirm-password"
                      className="text-xs font-medium"
                    >
                      Xác nhận mật khẩu <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="cust-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (fieldErrors.confirm_password) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              confirm_password: '',
                            }));
                          }
                        }}
                        placeholder="Nhập lại mật khẩu"
                        className={`h-9 bg-background ps-8 pe-9 font-mono text-xs ${
                          fieldErrors.confirm_password
                            ? 'border-destructive focus-visible:ring-destructive/30'
                            : ''
                        }`}
                        disabled={isSubmitting}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                        tabIndex={-1}
                        title={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                      </button>
                    </div>
                    {fieldErrors.confirm_password ? (
                      <span className="text-[11px] text-destructive">
                        {fieldErrors.confirm_password}
                      </span>
                    ) : confirmPassword.length > 0 ? (
                      <span
                        className={`text-[10px] ${
                          passwordsMatch
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-destructive'
                        }`}
                      >
                        {passwordsMatch
                          ? 'Mật khẩu xác nhận khớp'
                          : 'Mật khẩu xác nhận chưa khớp'}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </DialogBody>

            <DialogFooter className="flex items-center justify-end gap-2 border-t border-border/70 bg-muted/20 px-6 py-3.5 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleClose(false)}
                disabled={isSubmitting}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                className="gap-1.5 font-medium"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Đang tạo...
                  </>
                ) : (
                  <>
                    <UserPlus className="size-3.5" />
                    Tạo khách hàng
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}


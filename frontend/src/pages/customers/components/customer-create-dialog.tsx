import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  EyeOff,
  Link as LinkIcon,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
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

  const { isCopied, copyToClipboard } = useCopyToClipboard({
    onCopy: () => toast.success('Đã sao chép thông tin đăng nhập vào bộ nhớ tạm'),
  });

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError('');
    setFieldErrors({});

    const rawValues: CreateCustomerFormValues = {
      username: username.trim(),
      email: email.trim(),
      password,
      confirm_password: confirmPassword,
      full_name: fullName.trim(),
      phone: phone.trim(),
      address: address.trim() || undefined,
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
        setGeneralError('Username hoặc email đã được dùng');
      } else if (parsed.status === 403 || parsed.code === 'FORBIDDEN') {
        setGeneralError('Bạn không có quyền tạo tài khoản khách hàng');
      } else if (parsed.errors && Object.keys(parsed.errors).length > 0) {
        setFieldErrors(parsed.errors);
        setGeneralError('Dữ liệu không hợp lệ. Vui lòng kiểm tra các trường.');
      } else {
        setGeneralError(parsed.message || 'Không thể tạo tài khoản khách hàng. Vui lòng thử lại.');
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="size-5 text-primary" />
            Tạo tài khoản khách hàng
          </DialogTitle>
          <DialogDescription>
            Tạo tài khoản đăng nhập app cho khách hàng. Tài khoản có quyền đặt dịch vụ ngay không cần xác thực email.
          </DialogDescription>
        </DialogHeader>

        {createdResult ? (
          <DialogBody className="space-y-4 py-2">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 flex flex-col gap-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Check className="size-5 text-emerald-500" />
                Tài khoản khách hàng đã tạo thành công cho {createdResult.fullName}!
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tài khoản được kích hoạt ngay lập tức. Vui lòng gửi thông tin đăng nhập dưới đây cho khách hàng và khuyên khách hàng đổi mật khẩu sau khi đăng nhập vào ứng dụng.
              </p>
            </div>

            {createdResult.linkedExisting && (
              <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-800 dark:text-sky-300 flex items-start gap-2.5 text-xs">
                <LinkIcon className="size-4 text-sky-500 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong>Đã nối với khách hàng có sẵn:</strong> Số điện thoại này trùng với khách từng đặt qua tổng đài hotline. Hệ thống đã tự động liên kết tài khoản với toàn bộ lịch sử đơn hàng và sổ địa chỉ trước đó.
                </div>
              </div>
            )}

            <div className="p-4 rounded-xl bg-muted/40 border border-border flex flex-col gap-3 font-mono text-xs">
              <div className="flex justify-between items-center py-1 border-b border-border/50">
                <span className="text-muted-foreground font-sans">Tên đăng nhập:</span>
                <span className="font-bold text-foreground text-sm">{createdResult.username}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-border/50">
                <span className="text-muted-foreground font-sans">Mật khẩu ban đầu:</span>
                <span className="font-bold text-primary text-sm tracking-wider">{createdResult.password}</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-muted-foreground font-sans">Vai trò:</span>
                <span className="font-sans font-medium text-emerald-600 dark:text-emerald-400">
                  CUSTOMER (Khách hàng)
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const info = `Tài khoản HRMSS:\nTên đăng nhập: ${createdResult.username}\nMật khẩu: ${createdResult.password}\n(Vui lòng đổi mật khẩu sau khi đăng nhập)`;
                  copyToClipboard(info);
                }}
                className="gap-1.5"
              >
                {isCopied ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4" />}
                {isCopied ? 'Đã sao chép' : 'Sao chép thông tin'}
              </Button>
              <Button type="button" onClick={() => handleClose(false)}>
                Hoàn tất & Đóng
              </Button>
            </div>
          </DialogBody>
        ) : (
          <form onSubmit={handleSubmit}>
            <DialogBody className="space-y-4 py-2">
              {generalError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{generalError}</span>
                </div>
              )}

              {/* Username & Full name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Username */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
                    Tên đăng nhập <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <User className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2" />
                    <Input
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value.replace(/\s+/g, ''));
                        if (fieldErrors.username) {
                          setFieldErrors((prev) => ({ ...prev, username: '' }));
                        }
                      }}
                      placeholder="vd: khachmoi"
                      maxLength={100}
                      className={`h-9 text-xs ps-8 font-mono ${
                        fieldErrors.username ? 'border-destructive focus-visible:ring-destructive/30' : ''
                      }`}
                      disabled={isSubmitting}
                      autoFocus
                    />
                  </div>
                  {fieldErrors.username ? (
                    <span className="text-[11px] text-destructive">{fieldErrors.username}</span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">Tối đa 100 ký tự, không chứa &quot;@&quot;</span>
                  )}
                </div>

                {/* Full name */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
                    Họ và tên <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (fieldErrors.full_name) {
                        setFieldErrors((prev) => ({ ...prev, full_name: '' }));
                      }
                    }}
                    placeholder="vd: Nguyễn Văn A"
                    maxLength={200}
                    className={`h-9 text-xs ${
                      fieldErrors.full_name ? 'border-destructive focus-visible:ring-destructive/30' : ''
                    }`}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.full_name && (
                    <span className="text-[11px] text-destructive">{fieldErrors.full_name}</span>
                  )}
                </div>
              </div>

              {/* Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Email */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
                    Email <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Mail className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value.trim());
                        if (fieldErrors.email) {
                          setFieldErrors((prev) => ({ ...prev, email: '' }));
                        }
                      }}
                      placeholder="vd: khachmoi@gmail.com"
                      className={`h-9 text-xs ps-8 ${
                        fieldErrors.email ? 'border-destructive focus-visible:ring-destructive/30' : ''
                      }`}
                      disabled={isSubmitting}
                    />
                  </div>
                  {fieldErrors.email && (
                    <span className="text-[11px] text-destructive">{fieldErrors.email}</span>
                  )}
                </div>

                {/* Phone */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
                    Số điện thoại <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Phone className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2" />
                    <Input
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value.trim());
                        if (fieldErrors.phone) {
                          setFieldErrors((prev) => ({ ...prev, phone: '' }));
                        }
                      }}
                      placeholder="vd: 0912345678 hoặc +84..."
                      className={`h-9 text-xs ps-8 font-mono ${
                        fieldErrors.phone ? 'border-destructive focus-visible:ring-destructive/30' : ''
                      }`}
                      disabled={isSubmitting}
                    />
                  </div>
                  {fieldErrors.phone ? (
                    <span className="text-[11px] text-destructive">{fieldErrors.phone}</span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">9–15 chữ số, có thể bắt đầu bằng &quot;+&quot;</span>
                  )}
                </div>
              </div>

              {/* Password & Confirm password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Password */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
                    Mật khẩu <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => ({ ...prev, password: '' }));
                        }
                      }}
                      placeholder="8–64 ký tự"
                      className={`h-9 text-xs pe-8 font-mono ${
                        fieldErrors.password ? 'border-destructive focus-visible:ring-destructive/30' : ''
                      }`}
                      disabled={isSubmitting}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      tabIndex={-1}
                      title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <span className="text-[11px] text-destructive">{fieldErrors.password}</span>
                  )}
                </div>

                {/* Confirm password */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
                    Xác nhận mật khẩu <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (fieldErrors.confirm_password) {
                          setFieldErrors((prev) => ({ ...prev, confirm_password: '' }));
                        }
                      }}
                      placeholder="Nhập lại mật khẩu"
                      className={`h-9 text-xs pe-8 font-mono ${
                        fieldErrors.confirm_password ? 'border-destructive focus-visible:ring-destructive/30' : ''
                      }`}
                      disabled={isSubmitting}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      tabIndex={-1}
                      title={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {fieldErrors.confirm_password && (
                    <span className="text-[11px] text-destructive">{fieldErrors.confirm_password}</span>
                  )}
                </div>
              </div>

              {/* Address */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold">
                  Địa chỉ <span className="text-muted-foreground font-normal">(Tùy chọn)</span>
                </Label>
                <div className="relative">
                  <MapPin className="size-3.5 text-muted-foreground absolute start-2.5 top-3" />
                  <Textarea
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (fieldErrors.address) {
                        setFieldErrors((prev) => ({ ...prev, address: '' }));
                      }
                    }}
                    placeholder="vd: 12 Phố Huế, Hai Bà Trưng, Hà Nội"
                    maxLength={500}
                    rows={2}
                    className={`text-xs ps-8 resize-none ${
                      fieldErrors.address ? 'border-destructive focus-visible:ring-destructive/30' : ''
                    }`}
                    disabled={isSubmitting}
                  />
                </div>
                {fieldErrors.address ? (
                  <span className="text-[11px] text-destructive">{fieldErrors.address}</span>
                ) : (
                  <span className="text-[10px] text-muted-foreground">Nếu có, nhập từ 5 đến 500 ký tự</span>
                )}
              </div>
            </DialogBody>

            <DialogFooter className="px-6 py-3 border-t border-border flex justify-end gap-2">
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
                className="gap-1.5"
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


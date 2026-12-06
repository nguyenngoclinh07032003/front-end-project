import { useEffect, useMemo, useRef, useState } from 'react';
import { useActiveCategoriesQuery } from '@/pages/services/api/services.queries';
import { CategoryIcon } from '@/pages/services/category-icon';
import type { CategoryListItem } from '@/schemas/service-category.schemas';
import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  Landmark,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plus,
  Shield,
  ShieldAlert,
  Upload,
  User,
  UserPlus,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { usePermission } from '@/hooks/use-permission';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useCreateUser,
  useNextEmployeeCode,
  usePositions,
  useRoleOptions,
  usersApi,
} from '../api';
import { createUserSchema } from '../schemas';
import { CreateUserDto, formatRoleName } from '../types';
import { generateSecurePassword as generateStrongPassword } from '@/lib/secure-password';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function isTechnicianRoleName(name?: string | null): boolean {
  if (!name) return false;
  const lower = name.toLowerCase();
  return (
    lower.includes('technician') ||
    lower.includes('kỹ thuật viên') ||
    lower.includes('thợ')
  );
}

export function UserCreateDialog({ open, onOpenChange, onSuccess }: Props) {
  // Form fields
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [hasCustomEmployeeCode, setHasCustomEmployeeCode] = useState(false);
  const [department, setDepartment] = useState('');
  const [positionId, setPositionId] = useState<string>('');
  const [hireDate, setHireDate] = useState('');
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);

  // Permission & Technician Specialties
  const { canManageSpecialties } = usePermission();
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  // Profile fields (Thông tin cá nhân)
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [idCardNumber, setIdCardNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankName, setBankName] = useState('');
  const [showProfileFields, setShowProfileFields] = useState(false);

  // UI state
  const createMutation = useCreateUser();

  const isSubmitting = createMutation.isPending;
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmEmptyRoles, setConfirmEmptyRoles] = useState(false);

  // Success summary modal
  const [createdSummary, setCreatedSummary] = useState<{
    username: string;
    password: string;
    fullName: string;
    specialties?: string[];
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

  const handleSuggestUsername = () => {
    const ascii = fullName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    if (!ascii) {
      toast.info('Nhập họ và tên trước để tạo tên đăng nhập gợi ý');
      return;
    }
    setUsername(ascii.slice(0, 24));
    if (fieldErrors.username) {
      setFieldErrors((prev) => ({ ...prev, username: '' }));
    }
  };

  // Fetch available roles & positions (shared caches)
  const { data: roles = [], isLoading: isLoadingRoles } = useRoleOptions({
    enabled: open,
  });

  const selectedRole = roles.find((r) => selectedRoleIds.includes(r.id));
  const selectedRoleCode = selectedRole?.name
    ? selectedRole.name.toUpperCase()
    : undefined;

  const { data: positions = [], isLoading: isLoadingPositions } = usePositions(
    selectedRoleCode ? { role: selectedRoleCode } : undefined,
    { enabled: open },
  );

  useEffect(() => {
    if (positionId && positions.length > 0) {
      const exists = positions.some((p) => String(p.id) === positionId);
      if (!exists) {
        setPositionId('');
      }
    }
  }, [positions, positionId]);

  // Fetch next employee code suggestion (GET /users/next-employee-code).
  // Suggestion only — the server does NOT auto-assign employeeCode.
  const {
    data: nextEmpCodeData,
    isFetching: isLoadingNextCode,
    refetch: refetchNextEmpCode,
  } = useNextEmployeeCode({
    enabled: open,
  });

  // Pre-fill the suggestion (editable / clearable) unless the user has
  // touched the field. Wait for the fresh fetch so a stale code from a
  // previous open never lands in the input.
  useEffect(() => {
    if (
      open &&
      !isLoadingNextCode &&
      nextEmpCodeData?.code &&
      !hasCustomEmployeeCode
    ) {
      setEmployeeCode(nextEmpCodeData.code);
    }
  }, [open, isLoadingNextCode, nextEmpCodeData?.code, hasCustomEmployeeCode]);

  // Check if any selected role is Technician
  const isTechnicianSelected = selectedRoleIds.some((id) => {
    const role = roles.find((r) => r.id === id);
    return role ? isTechnicianRoleName(role.name) : false;
  });

  // Only show & send specialties if role is technician AND user has specialty.manage permission
  const showSpecialties = isTechnicianSelected && canManageSpecialties;

  // Query active service categories for technician specialties
  const {
    data: activeCategories = [],
    isLoading: isLoadingCategories,
    error: categoriesError,
  } = useActiveCategoriesQuery(open && showSpecialties);

  const categoriesToDisplay: CategoryListItem[] = activeCategories;

  const isCategorySelected = (cat: CategoryListItem) => {
    return selectedCategoryIds.includes(String(cat.category_id));
  };

  const handleToggleCategory = (cat: CategoryListItem) => {
    const id = String(cat.category_id);
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleSelectAllCategories = () => {
    setSelectedCategoryIds(
      categoriesToDisplay.map((c) => String(c.category_id)),
    );
  };

  const handleClearAllCategories = () => {
    setSelectedCategoryIds([]);
  };

  const selectedCategoryCount = selectedCategoryIds.length;

  const selectedSpecialtyNames = useMemo(() => {
    return categoriesToDisplay
      .filter((cat) => selectedCategoryIds.includes(String(cat.category_id)))
      .map((cat) => cat.category_name);
  }, [categoriesToDisplay, selectedCategoryIds]);

  const handleRefreshEmployeeCode = async () => {
    const res = await refetchNextEmpCode();
    if (res.data?.code) {
      setEmployeeCode(res.data.code);
      setHasCustomEmployeeCode(false);
      setFieldErrors((prev) => ({ ...prev, employeeCode: '' }));
    }
  };

  const ALLOWED_AVATAR_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
  ];
  const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5 MB

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        avatar: 'Chỉ chấp nhận file ảnh (JPEG, PNG, WebP, GIF)',
      }));
      return;
    }

    if (file.size > MAX_AVATAR_SIZE) {
      setFieldErrors((prev) => ({
        ...prev,
        avatar: 'Dung lượng ảnh tối đa 5 MB',
      }));
      return;
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.avatar;
      delete next.avatarUrl;
      return next;
    });

    setAvatarFile(file);
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);
  };

  const handleRemoveAvatar = () => {
    setAvatarFile(null);
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
      setAvatarPreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const resetForm = () => {
    setUsername('');
    setPassword('');
    setShowPassword(false);
    setFullName('');
    setEmail('');
    setEmployeeCode('');
    setHasCustomEmployeeCode(false);
    setDepartment('');
    setPositionId('');
    setHireDate('');
    setSelectedRoleIds([]);
    setSelectedCategoryIds([]);

    setPhone('');
    setAvatarUrl('');
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
      setAvatarPreview(null);
    }
    setAvatarFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIdCardNumber('');
    setDateOfBirth('');
    setAddress('');
    setBankAccount('');
    setBankName('');
    setShowProfileFields(false);
    setErrorMsg('');
    setFieldErrors({});
    setConfirmEmptyRoles(false);
    setCreatedSummary(null);
    setCopiedField(null);
  };

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm();
    }
    onOpenChange(newOpen);
  };

  const validate = (): boolean => {
    const cleanBankAccount = bankAccount.replace(/[\s-]+/g, '');
    const hasProfileData = Boolean(
      phone.trim() ||
      avatarFile ||
      avatarUrl.trim() ||
      idCardNumber.trim() ||
      dateOfBirth.trim() ||
      address.trim() ||
      cleanBankAccount ||
      bankName.trim(),
    );

    const profile = hasProfileData
      ? {
          phone: phone.trim() || undefined,
          avatarUrl: avatarUrl.trim() || undefined,
          idCardNumber: idCardNumber.trim() || undefined,
          dateOfBirth: dateOfBirth.trim() || undefined,
          address: address.trim() || undefined,
          bankAccount: cleanBankAccount || undefined,
          bankName: bankName.trim() || undefined,
        }
      : undefined;

    const result = createUserSchema.safeParse({
      username,
      password,
      fullName,
      email: email.trim(),
      employeeCode: employeeCode.trim() || undefined,
      department: department.trim() || undefined,
      positionId: positionId ? Number(positionId) : undefined,
      hireDate: hireDate.trim() || undefined,
      employmentStatus: 'active',
      roleIds: selectedRoleIds,
      category_ids: showSpecialties ? selectedCategoryIds : undefined,
      specialties: showSpecialties ? selectedSpecialtyNames : [],
      profile,
    });

    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const fieldName =
          (issue.path[issue.path.length - 1] as string) ||
          (issue.path[0] as string);
        if (!errors[fieldName]) {
          errors[fieldName] = issue.message;
        }
      });
      setFieldErrors(errors);

      if (
        errors.phone ||
        errors.avatarUrl ||
        errors.idCardNumber ||
        errors.dateOfBirth ||
        errors.address ||
        errors.bankAccount ||
        errors.bankName
      ) {
        setShowProfileFields(true);
      }
      return false;
    }

    setFieldErrors({});
    return true;
  };

  const toggleRole = (roleId: number) => {
    setSelectedRoleIds((prev) =>
      prev.includes(roleId)
        ? prev.filter((id) => id !== roleId)
        : [...prev, roleId],
    );
    if (confirmEmptyRoles) {
      setConfirmEmptyRoles(false);
    }
  };

  const handleSubmit = async () => {
    setErrorMsg('');
    setFieldErrors({});

    if (!validate()) {
      return;
    }

    // Check if roleIds is empty and user has not confirmed yet
    if (selectedRoleIds.length === 0 && !confirmEmptyRoles) {
      setConfirmEmptyRoles(true);
      return;
    }

    try {
      const cleanBankAccount = bankAccount.replace(/[\s-]+/g, '');
      const hasProfileData = Boolean(
        phone.trim() ||
        avatarFile ||
        avatarUrl.trim() ||
        idCardNumber.trim() ||
        dateOfBirth.trim() ||
        address.trim() ||
        cleanBankAccount ||
        bankName.trim(),
      );

      const profilePayload = hasProfileData
        ? {
            ...(phone.trim() ? { phone: phone.trim() } : {}),
            ...(avatarUrl.trim() ? { avatarUrl: avatarUrl.trim() } : {}),
            ...(idCardNumber.trim()
              ? { idCardNumber: idCardNumber.trim() }
              : {}),
            ...(dateOfBirth.trim()
              ? { dateOfBirth: dateOfBirth.trim().substring(0, 10) }
              : {}),
            ...(address.trim() ? { address: address.trim() } : {}),
            ...(cleanBankAccount ? { bankAccount: cleanBankAccount } : {}),
            ...(bankName.trim() ? { bankName: bankName.trim() } : {}),
          }
        : undefined;

      const payload: CreateUserDto = {
        username: username.trim(),
        password,
        fullName: fullName.trim(),
        employmentStatus: 'active',
        email: email.trim(),
        ...(employeeCode.trim() ? { employeeCode: employeeCode.trim() } : {}),
        ...(department.trim() ? { department: department.trim() } : {}),
        ...(positionId ? { positionId: Number(positionId) } : {}),
        ...(hireDate ? { hireDate } : {}),
        ...(selectedRoleIds.length > 0 ? { roleIds: selectedRoleIds } : {}),
        ...(profilePayload ? { profile: profilePayload } : {}),
      };

      const newUser = await createMutation.mutateAsync({
        dto: payload,
        file: avatarFile,
      });

      // Nếu là kỹ thuật viên và có chọn chuyên môn, cập nhật chuyên môn qua API riêng
      if (showSpecialties && selectedCategoryIds.length > 0 && newUser?.id) {
        try {
          await usersApi.updateTechnicianSpecialties(
            newUser.id,
            selectedCategoryIds,
          );
        } catch {
          // Bỏ qua lỗi phụ nếu đã tạo xong user
        }
      }

      toast.success('Tạo tài khoản nhân viên thành công!');
      onSuccess?.();

      // Show credentials summary dialog so admin can copy credentials
      setCreatedSummary({
        username: username.trim(),
        password,
        fullName: fullName.trim(),
        specialties: showSpecialties ? selectedSpecialtyNames : undefined,
      });
    } catch (e) {
      const error = parseApiError(e, 'Đã có lỗi xảy ra khi tạo nhân viên.');

      if (error.code === 'POSITION_ROLE_MISMATCH') {
        setFieldErrors((prev) => ({
          ...prev,
          positionId: 'Chức vụ không thuộc vai trò đã chọn.',
        }));
        setErrorMsg('Chức vụ không phù hợp với vai trò của nhân sự.');
      } else if (error.code === 'NOT_TECHNICIAN') {
        setErrorMsg('Tài khoản không phải kỹ thuật viên');
      } else if (error.code === 'FORBIDDEN' || error.status === 403) {
        setErrorMsg('Người thao tác thiếu quyền specialty.manage');
      } else if (error.code === 'CATEGORY_NOT_FOUND') {
        setErrorMsg('Loại dịch vụ không tồn tại');
      } else if (error.code === 'CATEGORY_INACTIVE') {
        setErrorMsg('Loại dịch vụ này đang tắt, không gán được');
      } else if (error.code === 'DUPLICATE_RESOURCE' && error.details?.fields) {
        const errors: Record<string, string> = {};
        for (const f of error.details.fields) {
          if (f === 'username')
            errors.username = 'Tên đăng nhập này đã được sử dụng';
          if (f === 'email')
            errors.email = 'Email này đã được sử dụng bởi tài khoản khác';
          if (f === 'employeeCode')
            errors.employeeCode =
              'Mã nhân viên này vừa có người dùng. Bấm "Lấy mã mới" để nhận mã kế tiếp.';
        }
        setFieldErrors(errors);
        setErrorMsg(
          'Phát hiện thông tin bị trùng lặp. Vui lòng kiểm tra các trường được đánh dấu.',
        );
      } else if (error.errors && Object.keys(error.errors).length > 0) {
        setFieldErrors(error.errors);
        setErrorMsg(
          'Dữ liệu không hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.',
        );
      } else {
        setErrorMsg(error.message);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/70 shrink-0">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {createdSummary ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <UserPlus className="size-5" />
              )}
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-semibold text-foreground">
                {createdSummary
                  ? 'Tạo tài khoản nhân viên thành công'
                  : 'Thêm nhân viên mới'}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
                {createdSummary
                  ? 'Sao chép thông tin đăng nhập dưới đây để bàn giao trực tiếp cho nhân viên.'
                  : 'Tạo tài khoản nội bộ, thiết lập mật khẩu ban đầu, thông tin công việc và phân quyền vai trò.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {createdSummary ? (
          <>
            <DialogBody className="space-y-4 overflow-y-auto px-6 py-5">
              {showSpecialties && categoriesError && (
                <p role="alert" className="text-sm text-destructive">
                  Không tải được danh mục chuyên môn:{' '}
                  {parseApiError(categoriesError).message}
                </p>
              )}
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 flex flex-col gap-2">
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Check className="size-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    Đã tạo tài khoản cho{' '}
                    <span className="underline decoration-emerald-500/40 underline-offset-2">
                      {createdSummary.fullName}
                    </span>
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Hệ thống <strong>không gửi email</strong> chứa mật khẩu ban đầu. Vui lòng sao chép thông tin bên dưới để gửi cho nhân viên qua kênh bảo mật. Nhân viên sẽ được yêu cầu đổi mật khẩu trong lần đăng nhập đầu tiên.
                </p>
              </div>

              <div className="overflow-hidden rounded-xl border border-border bg-muted/30">
                <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                  <span className="text-xs text-muted-foreground">Tên đăng nhập</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-foreground">
                      {createdSummary.username}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-muted-foreground hover:text-foreground"
                      onClick={() => handleCopySingle('username', createdSummary.username)}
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
                      {createdSummary.password}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-muted-foreground hover:text-foreground"
                      onClick={() => handleCopySingle('password', createdSummary.password)}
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
                  <span className="text-xs text-muted-foreground">Trạng thái mật khẩu</span>
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                    Bắt buộc đổi khi đăng nhập lần đầu
                  </span>
                </div>
                {createdSummary.specialties &&
                  createdSummary.specialties.length > 0 && (
                    <div className="flex flex-col gap-1.5 border-t border-border/60 px-4 py-3">
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Wrench className="size-3.5 text-primary" />
                        Chuyên môn Kỹ thuật viên:
                      </span>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {createdSummary.specialties.map((spec) => (
                          <span
                            key={spec}
                            className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[11px] font-medium border border-primary/20"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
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
                Thêm nhân viên khác
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const info = `Tài khoản nhân viên HRMSS:\nTên đăng nhập: ${createdSummary.username}\nMật khẩu ban đầu: ${createdSummary.password}\n(Lưu ý: Vui lòng đổi mật khẩu trong lần đăng nhập đầu tiên)`;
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
          <>
            <DialogBody className="space-y-4 overflow-y-auto px-6 py-4 flex-1">
              {showSpecialties && categoriesError && (
                <p role="alert" className="text-sm text-destructive">
                  Không tải được danh mục chuyên môn:{' '}
                  {parseApiError(categoriesError).message}
                </p>
              )}
              {/* Important Admin Note */}
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
                <ShieldAlert className="size-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong>Bàn giao mật khẩu:</strong> Hệ thống không gửi mật khẩu qua email. Quản trị viên cấp trực tiếp mật khẩu ban đầu cho nhân viên và hệ thống sẽ yêu cầu đổi lại khi đăng nhập lần đầu.
                </div>
              </div>

              {/* Section 1: Thông tin nhân sự & công việc */}
              <div className="space-y-3.5 rounded-xl border border-border/70 bg-muted/20 p-4">
                <div className="flex items-center gap-2 border-b border-border/60 pb-2">
                  <Briefcase className="size-3.5 text-primary" />
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                    1. Thông tin nhân sự &amp; công việc
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Full Name */}
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-medium">
                      Họ và tên <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (fieldErrors.fullName) {
                          setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                        }
                      }}
                      placeholder="VD: Trần Minh Huy"
                      autoFocus
                      className={`h-9 bg-background text-xs ${
                        fieldErrors.fullName
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                      disabled={isSubmitting}
                    />
                    {fieldErrors.fullName && (
                      <span className="text-[11px] text-destructive">
                        {fieldErrors.fullName}
                      </span>
                    )}
                  </div>

                  {/* Email */}
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-medium">
                      Địa chỉ email <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (fieldErrors.email) {
                            setFieldErrors((prev) => ({ ...prev, email: '' }));
                          }
                        }}
                        placeholder="VD: huy.tran@minhduc.vn"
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

                  {/* Employee Code */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-medium">Mã nhân viên</Label>
                      {isLoadingNextCode ? (
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Loader2 className="size-3 animate-spin" /> Đang lấy mã...
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleRefreshEmployeeCode}
                          disabled={isSubmitting}
                          className="text-[11px] text-primary hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          title="Lấy lại mã gợi ý mới nhất từ hệ thống"
                        >
                          <Wand2 className="size-3" /> Lấy mã mới
                        </button>
                      )}
                    </div>
                    <Input
                      value={employeeCode}
                      onChange={(e) => {
                        setHasCustomEmployeeCode(true);
                        setEmployeeCode(e.target.value.toUpperCase());
                        if (fieldErrors.employeeCode) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            employeeCode: '',
                          }));
                        }
                      }}
                      placeholder={nextEmpCodeData?.code || 'EMP001'}
                      className={`font-mono text-xs h-9 bg-background ${
                        fieldErrors.employeeCode
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                      disabled={isSubmitting}
                    />
                    {fieldErrors.employeeCode ? (
                      <span className="text-[11px] text-destructive">
                        {fieldErrors.employeeCode}
                      </span>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">
                        Gợi ý tự động, có thể sửa hoặc để trống.
                      </span>
                    )}
                  </div>

                  {/* Department */}
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-medium">Phòng ban</Label>
                    <Input
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="VD: Kỹ thuật, Điều phối, Văn phòng..."
                      className="h-9 bg-background text-xs"
                      disabled={isSubmitting}
                    />
                  </div>

                  {/* Position / Chức vụ */}
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-medium">Chức vụ</Label>
                    <Select
                      value={positionId || 'none'}
                      onValueChange={(val) =>
                        setPositionId(val === 'none' ? '' : val)
                      }
                      disabled={isSubmitting || isLoadingPositions}
                    >
                      <SelectTrigger className="h-9 bg-background text-xs">
                        <SelectValue placeholder="Chọn chức vụ" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">
                          -- Chưa chọn chức vụ --
                        </SelectItem>
                        {positions.map((pos) => (
                          <SelectItem key={pos.id} value={String(pos.id)}>
                            {pos.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldErrors.positionId && (
                      <p role="alert" className="text-xs text-destructive">
                        {fieldErrors.positionId}
                      </p>
                    )}
                  </div>

                  {/* Hire Date */}
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-medium">Ngày vào làm</Label>
                    <DatePicker
                      value={hireDate}
                      onChange={setHireDate}
                      className="h-9 bg-background text-xs"
                      clearable
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Tài khoản đăng nhập */}
              <div className="space-y-3.5 rounded-xl border border-border/70 bg-muted/20 p-4">
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="size-3.5 text-primary" />
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                      2. Tài khoản đăng nhập
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPassword(generateStrongPassword());
                      setShowPassword(true);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: '' }));
                      }
                    }}
                    disabled={isSubmitting}
                    className="text-[11px] font-medium text-primary hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    title="Tạo mật khẩu mạnh ngẫu nhiên"
                  >
                    <Wand2 className="size-3" /> Tạo mật khẩu nhanh
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Username */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs font-medium">
                        Tên đăng nhập <span className="text-destructive">*</span>
                      </Label>
                      <button
                        type="button"
                        onClick={handleSuggestUsername}
                        disabled={isSubmitting}
                        className="text-[11px] font-medium text-primary hover:underline cursor-pointer disabled:opacity-50"
                      >
                        Gợi ý từ họ tên
                      </button>
                    </div>
                    <div className="relative">
                      <User className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={username}
                        onChange={(e) => {
                          setUsername(e.target.value.replace(/\s+/g, ''));
                          if (fieldErrors.username) {
                            setFieldErrors((prev) => ({ ...prev, username: '' }));
                          }
                        }}
                        placeholder="VD: huytran"
                        className={`font-mono text-xs h-9 bg-background ps-8 ${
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
                        3–50 ký tự gồm chữ, số và ., _, -.
                      </span>
                    )}
                  </div>

                  {/* Password with generator & real-time counter */}
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-medium">
                      Mật khẩu ban đầu <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (fieldErrors.password) {
                            setFieldErrors((prev) => ({ ...prev, password: '' }));
                          }
                        }}
                        placeholder="Tối thiểu 12 ký tự"
                        className={`font-mono text-xs h-9 bg-background ps-8 pe-10 ${
                          fieldErrors.password
                            ? 'border-destructive focus-visible:ring-destructive/30'
                            : ''
                        }`}
                        disabled={isSubmitting}
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowPassword(!showPassword)}
                        title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      {fieldErrors.password ? (
                        <span className="text-[11px] text-destructive">
                          {fieldErrors.password}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          Tối thiểu 12 ký tự
                        </span>
                      )}
                      <span
                        className={`font-mono font-medium ${
                          password.length >= 12
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : password.length > 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-muted-foreground'
                        }`}
                      >
                        {password.length}/12 ký tự
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {
                <>
                  {/* Personal Profile Section (Collapsible) */}
                  <div className="rounded-xl border border-border overflow-hidden bg-card">
                    <button
                      type="button"
                      onClick={() => setShowProfileFields((prev) => !prev)}
                      className="w-full p-3.5 bg-muted/20 hover:bg-muted/30 transition-colors flex items-center justify-between text-start cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-2">
                        <div className="size-6 rounded bg-primary/10 text-primary flex items-center justify-center">
                          <CreditCard className="size-3.5" />
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-foreground">
                            Hồ sơ cá nhân (Tùy chọn)
                          </h4>
                          <p className="text-[11px] text-muted-foreground">
                            Số điện thoại, CCCD/CMND, ngày sinh, địa chỉ và tài
                            khoản ngân hàng
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{showProfileFields ? 'Thu gọn' : 'Mở rộng'}</span>
                        {showProfileFields ? (
                          <ChevronUp className="size-4" />
                        ) : (
                          <ChevronDown className="size-4" />
                        )}
                      </div>
                    </button>

                    {showProfileFields && (
                      <div className="p-4 space-y-4 border-t border-border bg-card">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Phone */}
                          <div className="flex flex-col gap-1.5">
                            <Label className="text-xs font-semibold">
                              Số điện thoại
                            </Label>
                            <div className="relative">
                              <Phone className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2" />
                              <Input
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="vd: 0912345678 hoặc +84..."
                                className={`h-9 text-xs ps-8 ${
                                  fieldErrors.phone
                                    ? 'border-destructive focus-visible:ring-destructive/30'
                                    : ''
                                }`}
                                disabled={isSubmitting}
                              />
                            </div>
                            {fieldErrors.phone && (
                              <span className="text-[11px] text-destructive">
                                {fieldErrors.phone}
                              </span>
                            )}
                          </div>

                          {/* Date of Birth */}
                          <div className="flex flex-col gap-1.5">
                            <Label className="text-xs font-semibold">
                              Ngày sinh
                            </Label>
                            <DatePicker
                              value={dateOfBirth}
                              onChange={setDateOfBirth}
                              disableFuture
                              clearable
                              invalid={!!fieldErrors.dateOfBirth}
                              className="h-9 text-xs"
                              disabled={isSubmitting}
                            />
                            {fieldErrors.dateOfBirth && (
                              <span className="text-[11px] text-destructive">
                                {fieldErrors.dateOfBirth}
                              </span>
                            )}
                          </div>

                          {/* ID Card Number */}
                          <div className="flex flex-col gap-1.5">
                            <Label className="text-xs font-semibold">
                              Số CMND / CCCD
                            </Label>
                            <Input
                              value={idCardNumber}
                              onChange={(e) =>
                                setIdCardNumber(e.target.value.trim())
                              }
                              placeholder="Đúng 9 hoặc 12 chữ số"
                              maxLength={12}
                              className={`font-mono text-xs h-9 ${
                                fieldErrors.idCardNumber
                                  ? 'border-destructive focus-visible:ring-destructive/30'
                                  : ''
                              }`}
                              disabled={isSubmitting}
                            />
                            {fieldErrors.idCardNumber && (
                              <span className="text-[11px] text-destructive">
                                {fieldErrors.idCardNumber}
                              </span>
                            )}
                          </div>

                          {/* Avatar Upload */}
                          <div className="flex flex-col gap-1.5">
                            <Label className="text-xs font-semibold">
                              Ảnh đại diện (Tùy chọn)
                            </Label>
                            <input
                              type="file"
                              ref={fileInputRef}
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              className="hidden"
                              onChange={handleAvatarFileChange}
                              disabled={isSubmitting}
                            />
                            <div className="flex items-center gap-3">
                              <div
                                onClick={() =>
                                  !isSubmitting && fileInputRef.current?.click()
                                }
                                className="size-14 rounded-full border-2 border-dashed border-border hover:border-primary/60 bg-muted/40 overflow-hidden shrink-0 flex items-center justify-center cursor-pointer transition-colors group relative"
                                title="Nhấp để tải ảnh từ máy lên"
                              >
                                {avatarPreview ? (
                                  <img
                                    src={avatarPreview}
                                    alt="Xem trước avatar"
                                    className="size-full object-cover"
                                  />
                                ) : (
                                  <div className="flex flex-col items-center justify-center text-muted-foreground group-hover:text-primary transition-colors">
                                    <Upload className="size-4" />
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-8 text-xs gap-1.5"
                                    onClick={() =>
                                      fileInputRef.current?.click()
                                    }
                                    disabled={isSubmitting}
                                  >
                                    <Upload className="size-3.5" />
                                    {avatarFile
                                      ? 'Đổi ảnh khác'
                                      : 'Tải ảnh từ máy lên'}
                                  </Button>
                                  {avatarFile && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 gap-1 px-2"
                                      onClick={handleRemoveAvatar}
                                      disabled={isSubmitting}
                                    >
                                      <X className="size-3.5" />
                                      Xóa
                                    </Button>
                                  )}
                                </div>
                                {avatarFile ? (
                                  <span className="text-[11px] font-medium text-foreground truncate">
                                    {avatarFile.name} (
                                    {(avatarFile.size / 1024).toFixed(0)} KB)
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-muted-foreground">
                                    Hỗ trợ JPG, PNG, WebP (tối đa 5 MB). Có thể
                                    để trống và cập nhật sau.
                                  </span>
                                )}
                              </div>
                            </div>
                            {fieldErrors.avatar && (
                              <span className="text-[11px] text-destructive">
                                {fieldErrors.avatar}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Address */}
                        <div className="flex flex-col gap-1.5">
                          <Label className="text-xs font-semibold">
                            Địa chỉ thường trú / liên hệ
                          </Label>
                          <div className="relative">
                            <MapPin className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2" />
                            <Input
                              value={address}
                              onChange={(e) => setAddress(e.target.value)}
                              placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành..."
                              className={`h-9 text-xs ps-8 ${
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

                        {/* Bank Information */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/50">
                          {/* Bank Name */}
                          <div className="flex flex-col gap-1.5">
                            <Label className="text-xs font-semibold">
                              Tên ngân hàng
                            </Label>
                            <div className="relative">
                              <Landmark className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2" />
                              <Input
                                value={bankName}
                                onChange={(e) => setBankName(e.target.value)}
                                placeholder="vd: Techcombank, Vietcombank..."
                                className={`h-9 text-xs ps-8 ${
                                  fieldErrors.bankName
                                    ? 'border-destructive focus-visible:ring-destructive/30'
                                    : ''
                                }`}
                                disabled={isSubmitting}
                              />
                            </div>
                            {fieldErrors.bankName && (
                              <span className="text-[11px] text-destructive">
                                {fieldErrors.bankName}
                              </span>
                            )}
                          </div>

                          {/* Bank Account */}
                          <div className="flex flex-col gap-1.5">
                            <Label className="text-xs font-semibold">
                              Số tài khoản ngân hàng
                            </Label>
                            <Input
                              value={bankAccount}
                              onChange={(e) => setBankAccount(e.target.value)}
                              placeholder="Chỉ gồm chữ số (6-30 ký tự)"
                              className={`font-mono text-xs h-9 ${
                                fieldErrors.bankAccount
                                  ? 'border-destructive focus-visible:ring-destructive/30'
                                  : ''
                              }`}
                              disabled={isSubmitting}
                            />
                            {fieldErrors.bankAccount && (
                              <span className="text-[11px] text-destructive">
                                {fieldErrors.bankAccount}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              }
              {
                <>
                  {/* Roles Selection */}
                  <div className="flex flex-col gap-2.5 p-4 rounded-xl bg-muted/20 border border-border/70">
                    <div className="flex items-center justify-between border-b border-border/60 pb-2">
                      <div className="flex items-center gap-2">
                        <Shield className="size-3.5 text-primary" />
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                          3. Phân quyền vai trò ban đầu
                        </h3>
                      </div>
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                        {selectedRoleIds.length} vai trò đã chọn
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Khuyến nghị chọn vai trò ngay khi tạo. Tài khoản chưa gán vai trò sẽ không hiển thị menu nghiệp vụ khi đăng nhập.
                    </p>

                    {isLoadingRoles ? (
                      <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" /> Đang tải danh sách vai trò...
                      </div>
                    ) : roles.length === 0 ? (
                      <div className="text-xs text-muted-foreground italic py-1">
                        Hệ thống không tìm thấy vai trò nào.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {roles.map((role) => {
                          const isSelected = selectedRoleIds.includes(role.id);
                          const isTech = isTechnicianRoleName(role.name);
                          return (
                            <div
                              key={role.id}
                              onClick={() => toggleRole(role.id)}
                              className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-primary/10 border-primary text-foreground'
                                  : 'bg-background hover:bg-muted/50 border-border text-muted-foreground'
                              }`}
                            >
                              <div
                                className={`size-4 rounded flex items-center justify-center border shrink-0 mt-0.5 ${
                                  isSelected
                                    ? 'bg-primary border-primary text-primary-foreground'
                                    : 'border-input bg-background'
                                }`}
                              >
                                {isSelected && <Check className="size-3" />}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-medium text-foreground flex items-center gap-1.5">
                                  {formatRoleName(role.name)}
                                  {isTech && (
                                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium border border-amber-500/20">
                                      Kỹ thuật viên
                                    </span>
                                  )}
                                </span>
                                {role.description && (
                                  <span className="text-[10px] text-muted-foreground line-clamp-1">
                                    {role.description}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Technician Specialties Selection Box */}
                    {showSpecialties && (
                      <div className="mt-3 p-3.5 rounded-xl border border-primary/30 bg-primary/5 space-y-3 animate-in fade-in-50 duration-200">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <div className="size-6 rounded-md bg-primary/20 text-primary flex items-center justify-center shrink-0">
                              <Wrench className="size-3.5" />
                            </div>
                            <div>
                              <h5 className="text-xs font-semibold text-foreground flex items-center gap-2">
                                Chuyên môn Kỹ thuật viên (Theo Loại dịch vụ)
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/20 text-primary font-medium">
                                  {selectedCategoryCount} đã chọn
                                </span>
                              </h5>
                              <p className="text-[11px] text-muted-foreground">
                                Chỉ định các loại thiết bị / loại dịch vụ kỹ
                                thuật viên đủ điều kiện phụ trách.
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 ms-auto">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-6 text-[11px] px-2"
                              onClick={handleSelectAllCategories}
                            >
                              Chọn tất cả
                            </Button>
                            {selectedCategoryIds.length > 0 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 text-[11px] px-2 text-muted-foreground hover:text-destructive"
                                onClick={handleClearAllCategories}
                              >
                                Bỏ chọn
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Categories Grid */}
                        {isLoadingCategories ? (
                          <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                            <Loader2 className="size-4 animate-spin text-primary" />
                            Đang tải danh mục dịch vụ...
                          </div>
                        ) : categoriesToDisplay.length === 0 ? (
                          <div className="p-3 rounded-lg bg-muted/30 border border-dashed text-center text-xs text-muted-foreground italic">
                            Chưa có Loại dịch vụ nào đang hoạt động trong hệ
                            thống.
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                            {categoriesToDisplay.map((cat) => {
                              const isChosen = isCategorySelected(cat);
                              return (
                                <div
                                  key={String(cat.category_id)}
                                  onClick={() => handleToggleCategory(cat)}
                                  className={`flex items-center gap-2.5 p-2 rounded-xl border cursor-pointer select-none transition-all ${
                                    isChosen
                                      ? 'bg-primary/10 border-primary text-primary font-medium shadow-xs'
                                      : 'bg-background hover:bg-muted/40 border-border text-foreground'
                                  }`}
                                >
                                  <div
                                    className={`size-4 rounded flex items-center justify-center border shrink-0 ${
                                      isChosen
                                        ? 'bg-primary border-primary text-primary-foreground'
                                        : 'border-input bg-background'
                                    }`}
                                  >
                                    {isChosen && <Check className="size-3" />}
                                  </div>
                                  <CategoryIcon
                                    name={cat.icon || cat.type_icon}
                                    color={cat.color_icon}
                                    className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg"
                                    iconClassName="size-3.5"
                                  />
                                  <span
                                    className="text-xs truncate flex-1"
                                    title={cat.category_name}
                                  >
                                    {cat.category_name}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              }
              {/* Empty roles warning alert before submission */}
              {confirmEmptyRoles && (
                <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex flex-col gap-2">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="size-4 text-amber-500 shrink-0" />
                    Nhân viên này chưa được gán vai trò nào!
                  </div>
                  <p>
                    Tài khoản chưa được gán vai trò vẫn có thể đăng nhập vào hệ
                    thống, nhưng sẽ không hiển thị danh mục chức năng và không
                    thể thực hiện bất kỳ nghiệp vụ nào. Bạn có chắc chắn muốn
                    tạo tài khoản này mà không gán bất kỳ vai trò nào không?
                  </p>
                  <div className="flex justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => setConfirmEmptyRoles(false)}
                    >
                      Quay lại bước chọn vai trò
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="h-7 text-xs bg-amber-600 hover:bg-amber-700 text-white"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                    >
                      Vẫn tạo tài khoản
                    </Button>
                  </div>
                </div>
              )}

              {/* General Error Message */}
              {errorMsg && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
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
                type="button"
                variant="primary"
                size="sm"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="gap-1.5 font-medium"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Đang tạo...
                  </>
                ) : (
                  <>
                    <UserPlus className="size-3.5" />
                    Tạo nhân viên
                  </>
                )}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

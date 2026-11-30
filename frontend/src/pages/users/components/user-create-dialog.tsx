import { useEffect, useMemo, useRef, useState } from 'react';
import { useActiveCategoriesQuery } from '@/pages/services/api/services.queries';
import { CategoryIcon } from '@/pages/services/category-icon';
import type { CategoryListItem } from '@/schemas/service-category.schemas';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Landmark,
  Loader2,
  MapPin,
  Phone,
  ShieldAlert,
  Upload,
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

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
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

  const { isCopied, copyToClipboard } = useCopyToClipboard({
    onCopy: () => toast.success('Account credentials copied to clipboard'),
  });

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
            errors.username = 'This username is already taken';
          if (f === 'email')
            errors.email = 'This email is already in use by another account';
          if (f === 'employeeCode')
            errors.employeeCode =
              'Mã nhân viên này vừa có người dùng. Bấm "Lấy mã mới" để nhận mã kế tiếp.';
        }
        setFieldErrors(errors);
        setErrorMsg(
          'Duplicate information detected. Please check the highlighted fields.',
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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="size-5 text-primary" />
            {'Thêm nhân viên mới'}
          </DialogTitle>
          <DialogDescription>
            Tạo tài khoản người dùng, thiết lập mật khẩu ban đầu và cấu hình các
            quyền hạn.
          </DialogDescription>
        </DialogHeader>

        {createdSummary ? (
          <DialogBody className="space-y-4 py-2">
            {showSpecialties && categoriesError && (
              <p role="alert" className="text-sm text-destructive">
                Không tải được danh mục chuyên môn:{' '}
                {parseApiError(categoriesError).message}
              </p>
            )}
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 flex flex-col gap-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Check className="size-5 text-emerald-500" />
                Tài khoản đã tạo thành công cho {createdSummary.fullName}!
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Hệ thống <strong>không gửi emails</strong> chứa mật khẩu ban
                đầu. Vui lòng sao chép thông tin đăng nhập dưới đây để chuyển
                trực tiếp cho người dùng hoặc gửi qua một kênh bảo mật. Nhân
                viên sẽ được yêu cầu thay đổi mật khẩu trong lần đăng nhập đầu
                tiên.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-muted/40 border border-border flex flex-col gap-3 font-mono text-xs">
              <div className="flex justify-between items-center py-1 border-b border-border/50">
                <span className="text-muted-foreground font-sans">
                  Tên người dùng:
                </span>
                <span className="font-bold text-foreground text-sm">
                  {createdSummary.username}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-border/50">
                <span className="text-muted-foreground font-sans">
                  Mật khẩu ban đầu:
                </span>
                <span className="font-bold text-primary text-sm tracking-wider">
                  {createdSummary.password}
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-muted-foreground font-sans">
                  Trạng thái mật khẩu:
                </span>
                <span className="text-amber-500 font-sans font-medium">
                  Yêu cầu khi đăng nhập lần đầu
                </span>
              </div>
              {createdSummary.specialties &&
                createdSummary.specialties.length > 0 && (
                  <div className="flex flex-col gap-1.5 py-1 pt-2 border-t border-border/50">
                    <span className="text-muted-foreground font-sans flex items-center gap-1.5">
                      <Wrench className="size-3.5 text-primary" />
                      Chuyên môn Kỹ thuật viên:
                    </span>
                    <div className="flex flex-wrap gap-1 font-sans">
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

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  const info = `Username: ${createdSummary.username}\nInitial Password: ${createdSummary.password}\n(Note: Required to change password upon first login)`;
                  copyToClipboard(info);
                }}
                className="gap-1.5"
              >
                {isCopied ? (
                  <Check className="size-4 text-emerald-500" />
                ) : (
                  <Copy className="size-4" />
                )}
                {isCopied ? 'Copied' : 'Copy Credentials'}
              </Button>
              <Button onClick={() => handleClose(false)}>
                Hoàn tất & Đóng
              </Button>
            </div>
          </DialogBody>
        ) : (
          <>
            <DialogBody className="space-y-4 py-2">
              {showSpecialties && categoriesError && (
                <p role="alert" className="text-sm text-destructive">
                  Không tải được danh mục chuyên môn:{' '}
                  {parseApiError(categoriesError).message}
                </p>
              )}
              {/* Important Admin Note */}
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
                <ShieldAlert className="size-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong>Ghi chú về việc bàn giao mật khẩu: </strong> Quản trị
                  viên thiết lập mật khẩu ban đầu và trực tiếp cung cấp mật khẩu
                  đó cho nhân viên. Để đảm bảo tuân thủ các yêu cầu về bảo mật,
                  hệ thống không gửi mật khẩu qua email.
                </div>
              </div>

              {/* Account Credentials Section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-muted/20 border border-border">
                {/* Username */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wider">
                    Tên người dùng <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value.replace(/\s+/g, ''));
                      if (fieldErrors.username) {
                        setFieldErrors((prev) => ({ ...prev, username: '' }));
                      }
                    }}
                    placeholder="ví dụ: Huy"
                    className={`font-mono text-xs h-9 ${
                      fieldErrors.username
                        ? 'border-destructive focus-visible:ring-destructive/30'
                        : ''
                    }`}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.username ? (
                    <span className="text-[11px] text-destructive">
                      {fieldErrors.username}
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">
                      Từ 3–50 ký tự, chỉ cho phép sử dụng chữ cái, chữ số và các
                      ký tự đặc biệt ., _, -.
                    </span>
                  )}
                </div>

                {/* Password with generator & real-time counter */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold uppercase tracking-wider">
                      Mật khẩu <span className="text-destructive">*</span>
                    </Label>
                    <button
                      type="button"
                      onClick={() => setPassword(generateStrongPassword())}
                      className="text-[11px] text-primary hover:underline flex items-center gap-1 cursor-pointer"
                      title="Generate strong random password"
                    >
                      <Wand2 className="size-3" /> Generate
                    </button>
                  </div>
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
                      placeholder={`Tối thiểu ${12} ký tự`}
                      className={`font-mono text-xs h-9 pe-16 ${
                        fieldErrors.password
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                      disabled={isSubmitting}
                    />
                    <div className="absolute end-1 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="p-1.5 text-muted-foreground hover:text-foreground cursor-pointer rounded"
                      >
                        {showPassword ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    {fieldErrors.password ? (
                      <span className="text-destructive">
                        {fieldErrors.password}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        Tối thiểu {12} ký tự.
                      </span>
                    )}
                    <span
                      className={`font-mono font-medium ${
                        password.length >= 12
                          ? 'text-emerald-500'
                          : password.length > 0
                            ? 'text-amber-500'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {password.length}/{12} ký tự
                    </span>
                  </div>
                </div>
              </div>

              {/* Profile Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Full Name */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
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
                    placeholder="ví dụ: Trần Huy"
                    className={`h-9 text-xs ${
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
                  <Label className="text-xs font-semibold">
                    Địa chỉ email <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) {
                        setFieldErrors((prev) => ({ ...prev, email: '' }));
                      }
                    }}
                    placeholder="Huy@example.com"
                    className={`h-9 text-xs ${
                      fieldErrors.email
                        ? 'border-destructive focus-visible:ring-destructive/30'
                        : ''
                    }`}
                    disabled={isSubmitting}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Đây là địa chỉ email được sử dụng để đăng nhập vào hệ thống.
                  </p>
                  {fieldErrors.email && (
                    <span className="text-[11px] text-destructive">
                      {fieldErrors.email}
                    </span>
                  )}
                </div>

                <>
                  {/* Employee Code */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">
                        Mã nhân viên (Employee Code)
                      </Label>
                      {isLoadingNextCode ? (
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Loader2 className="size-3 animate-spin" /> Đang lấy
                          mã gợi ý...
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
                      className={`font-mono text-xs h-9 ${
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
                        Mã được gợi ý tự động. Có thể chỉnh sửa hoặc xoá trống
                        (ví dụ tài khoản dịch vụ/bot không cần mã nhân viên).
                      </span>
                    )}
                  </div>

                  {/* Department */}
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-semibold">Department</Label>
                    <Input
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Sales, Engineering, HR..."
                      className="h-9 text-xs"
                      disabled={isSubmitting}
                    />
                  </div>

                  {/* Position / Chức vụ */}
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-semibold">
                      Chức vụ (Position)
                    </Label>
                    <Select
                      value={positionId || 'none'}
                      onValueChange={(val) =>
                        setPositionId(val === 'none' ? '' : val)
                      }
                      disabled={isSubmitting || isLoadingPositions}
                    >
                      <SelectTrigger className="h-9 text-xs">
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
                    <Label className="text-xs font-semibold">Hire Date</Label>
                    <DatePicker
                      value={hireDate}
                      onChange={setHireDate}
                      className="h-9 text-xs"
                      clearable
                      disabled={isSubmitting}
                    />
                  </div>
                </>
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
                  <div className="flex flex-col gap-2 p-3.5 rounded-xl bg-muted/20 border border-border">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold uppercase tracking-wider">
                        Phân quyền vai trò ban đầu
                      </Label>
                      <span className="text-[11px] text-muted-foreground">
                        {selectedRoleIds.length} role(s) selected
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Khuyến nghị phân quyền vai trò ngay tại thời điểm này. Các
                      tài khoản chưa được gán vai trò sẽ hiển thị thanh điều
                      hướng trống khi đăng nhập vào hệ thống.
                    </p>

                    {isLoadingRoles ? (
                      <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" /> Loading
                        roles...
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

            <DialogFooter className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => handleClose(false)}
                disabled={isSubmitting}
              >
                Huỷ
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="gap-1.5"
              >
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                Tạo nhân viên
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

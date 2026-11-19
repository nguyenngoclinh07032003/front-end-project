import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { useActiveCategoriesQuery } from '@/pages/services/api/services.queries';
import { CategoryIcon } from '@/pages/services/category-icon';
import type { CategoryListItem } from '@/schemas/service-category.schemas';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Building,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Edit3,
  Image as ImageIcon,
  Info,
  Landmark,
  Loader2,
  MapPin,
  Phone,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { mediaUrl } from '@/lib/media';
import { queryKeys } from '@/lib/query-keys';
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
  usePositions,
  useTechnicianSpecialties,
  useUpdateUser,
  useUserDetail,
} from '../api';
import { updateUserSchema } from '../schemas';
import { UpdateUserDto, UserListItem } from '../types';
import { isTechnicianRoleName } from './user-create-dialog';
import {
  useShiftTemplates,
  attendanceApi,
} from '@/pages/attendance_record/attendance/api';

interface Props {
  user: UserListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function UserEditDialog({ user, open, onOpenChange, onSuccess }: Props) {
  const { user: currentUser, refreshProfile } = useAuth();
  // Basic user fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [department, setDepartment] = useState('');
  const [positionId, setPositionId] = useState<string>('');
  const [hireDate, setHireDate] = useState('');

  // Profile fields
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [idCardNumber, setIdCardNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankName, setBankName] = useState('');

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
    setRemoveAvatar(false);
  };

  const handleRemoveAvatar = () => {
    setAvatarFile(null);
    if (avatarPreview && avatarPreview.startsWith('blob:')) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarPreview(null);
    setRemoveAvatar(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Profile visibility permission & collapse state
  const [hasProfilePermission, setHasProfilePermission] = useState(false);
  const [showProfileFields, setShowProfileFields] = useState(true);
  /** Baseline record used to compute the PATCH diff (detail, or table row as fallback) */
  const [detailedUser, setDetailedUser] = useState<UserListItem | null>(null);

  const queryClient = useQueryClient();
  const { canManageSpecialties } = usePermission();

  // Technician specialties state
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [isSpecialtiesTouched, setIsSpecialtiesTouched] = useState(false);

  // Check if target user is technician
  const isTechnician = Boolean(
    (detailedUser?.roles || user?.roles || []).some((r) =>
      isTechnicianRoleName(r.name),
    ),
  );
  const showSpecialties = isTechnician && canManageSpecialties;

  // Check if target user is manager or office staff
  const isOfficeOrManager = Boolean(
    (detailedUser?.roles || user?.roles || []).some((r) => {
      const code = (r.name || '').toUpperCase();
      return code.includes('MANAGER') || code.includes('OFFICE');
    }),
  );

  const userRoleCode = (
    detailedUser?.roles?.[0]?.name ||
    user?.roles?.[0]?.name ||
    ''
  ).toUpperCase();

  // Shift templates for office / manager
  const [selectedShiftTemplateId, setSelectedShiftTemplateId] =
    useState<string>('unchanged');
  const { data: shiftTemplates = [] } = useShiftTemplates({
    enabled: open && isOfficeOrManager,
  });

  const updateMutation = useUpdateUser();
  const isSubmitting = updateMutation.isPending;
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Shared positions cache filtered by user's role
  const { data: positions = [] } = usePositions(
    userRoleCode ? { role: userRoleCode } : undefined,
    { enabled: open },
  );

  // Active service categories (only fetch when technician specialties are shown)
  const {
    data: activeCategories = [],
    isLoading: isLoadingCategories,
    error: categoriesError,
  } = useActiveCategoriesQuery(open && showSpecialties);

  const categoriesToDisplay: CategoryListItem[] = activeCategories;

  // Fetch technician specialties from backend
  const {
    data: backendSpecialties,
    isLoading: isLoadingSpecialties,
    isFetching: isFetchingSpecialties,
    error: specialtiesError,
  } = useTechnicianSpecialties(user?.id, {
    enabled: open && showSpecialties,
  });

  // Full user record (includes `profile` only when caller has permission)
  const {
    data: detail,
    isFetching: isFetchingDetail,
    isError: isDetailError,
  } = useUserDetail(user?.id, { enabled: open && Boolean(user) });

  // Fill the form ONCE per opening, so a background refetch never wipes in-progress edits
  const [filledForUserId, setFilledForUserId] = useState<number | null>(null);
  const [seededSpecialtiesForUserId, setSeededSpecialtiesForUserId] = useState<
    number | null
  >(null);

  useEffect(() => {
    if (!open) {
      setFilledForUserId(null);
      setSeededSpecialtiesForUserId(null);
      setIsSpecialtiesTouched(false);
      setSelectedCategoryIds([]);
    }
  }, [open]);

  /** True until the form has been populated with fresh data for the current user */
  const isLoadingDetail = Boolean(open && user && filledForUserId !== user.id);

  useEffect(() => {
    if (!open || !user || filledForUserId === user.id) return;
    // Don't fill from a cached (possibly outdated) record while a fresh fetch is in flight
    if (isFetchingDetail) return;

    // Fallback to table row data if the detail request failed
    const data = detail ?? (isDetailError ? user : null);
    if (!data) return;

    setFilledForUserId(user.id);
    setErrorMsg('');
    setFieldErrors({});
    setDetailedUser(data);
    setFullName(data.fullName || '');
    setEmail(data.email || '');
    setEmployeeCode(data.employeeCode || '');
    setDepartment(data.department || '');
    setPositionId(data.positionId ? String(data.positionId) : '');
    setSelectedShiftTemplateId('unchanged');
    setHireDate(data.hireDate ? data.hireDate.substring(0, 10) : '');

    // Check if profile key exists in response (Section 4.2 of specification)
    const hasPerm = Boolean(detail) && 'profile' in data;
    setHasProfilePermission(hasPerm);

    const profile = hasPerm ? data.profile : null;
    setPhone(profile?.phone || '');
    setAvatarUrl(profile?.avatarUrl || '');
    setAvatarFile(null);
    setAvatarPreview(
      profile?.avatarUrl
        ? mediaUrl(profile.avatarUrl) || profile.avatarUrl
        : null,
    );
    setRemoveAvatar(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIdCardNumber(profile?.idCardNumber || '');
    setDateOfBirth(
      profile?.dateOfBirth ? profile.dateOfBirth.substring(0, 10) : '',
    );
    setAddress(profile?.address || '');
    setBankAccount(profile?.bankAccount || '');
    setBankName(profile?.bankName || '');
  }, [open, user, detail, isDetailError, isFetchingDetail, filledForUserId]);

  // Seed technician specialties from backend once when data is available
  useEffect(() => {
    if (!open || !user || !showSpecialties) return;
    if (seededSpecialtiesForUserId === user.id) return;
    if (isSpecialtiesTouched) return;
    if (isLoadingSpecialties) return;

    if (
      backendSpecialties !== undefined &&
      !specialtiesError &&
      !isFetchingSpecialties
    ) {
      setSelectedCategoryIds(
        backendSpecialties.map((item) => item.category_id),
      );
      setSeededSpecialtiesForUserId(user.id);
    }
  }, [
    open,
    user,
    showSpecialties,
    backendSpecialties,
    isLoadingSpecialties,
    specialtiesError,
    isFetchingSpecialties,
    categoriesToDisplay,
    isSpecialtiesTouched,
    seededSpecialtiesForUserId,
  ]);

  const isCategorySelected = (cat: CategoryListItem) => {
    return selectedCategoryIds.includes(String(cat.category_id));
  };

  const handleToggleCategory = (cat: CategoryListItem) => {
    if (
      isFetchingSpecialties ||
      specialtiesError ||
      categoriesError ||
      isSubmitting
    )
      return;
    setIsSpecialtiesTouched(true);
    const id = String(cat.category_id);
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleSelectAllCategories = () => {
    if (
      isFetchingSpecialties ||
      specialtiesError ||
      categoriesError ||
      isSubmitting
    )
      return;
    setIsSpecialtiesTouched(true);
    setSelectedCategoryIds(
      categoriesToDisplay.map((c) => String(c.category_id)),
    );
  };

  const handleClearAllCategories = () => {
    if (
      isFetchingSpecialties ||
      specialtiesError ||
      categoriesError ||
      isSubmitting
    )
      return;
    setIsSpecialtiesTouched(true);
    setSelectedCategoryIds([]);
  };

  const selectedCategoryCount = selectedCategoryIds.length;

  const handleSubmit = async () => {
    if (!user || isSubmitting || isLoadingDetail) return;
    setErrorMsg('');
    setFieldErrors({});

    const cleanBankAccount = bankAccount.replace(/[\s-]+/g, '');

    const profileData = hasProfilePermission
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

    const result = updateUserSchema.safeParse({
      fullName,
      email: email.trim() || undefined,
      employeeCode: employeeCode.trim() || undefined,
      department: department.trim() || undefined,
      positionId: positionId ? Number(positionId) : null,
      hireDate: hireDate.trim() || undefined,
      category_ids:
        showSpecialties && isSpecialtiesTouched
          ? selectedCategoryIds
          : undefined,
      profile: profileData,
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
      return;
    }

    // Compute diff: send only changed fields, send null if cleared, omit if unchanged
    const payload: UpdateUserDto = {};
    let hasChanges = false;

    const trimmedFullName = fullName.trim();
    if (trimmedFullName !== (detailedUser?.fullName || '')) {
      payload.fullName = trimmedFullName;
      hasChanges = true;
    }

    const trimmedEmail = email.trim();
    const origEmail = detailedUser?.email || '';
    if (trimmedEmail !== origEmail) {
      if (!trimmedEmail) {
        setFieldErrors((prev) => ({
          ...prev,
          email: 'Email là bắt buộc và không thể xóa trống',
        }));
        return;
      }
      payload.email = trimmedEmail;
      hasChanges = true;
    }

    const trimmedEmpCode = employeeCode.trim();
    const origEmpCode = detailedUser?.employeeCode || '';
    if (trimmedEmpCode !== origEmpCode) {
      payload.employeeCode = trimmedEmpCode ? trimmedEmpCode : null;
      hasChanges = true;
    }

    const trimmedDept = department.trim();
    const origDept = detailedUser?.department || '';
    if (trimmedDept !== origDept) {
      payload.department = trimmedDept ? trimmedDept : null;
      hasChanges = true;
    }

    const newPosId = positionId ? Number(positionId) : null;
    const origPosId = detailedUser?.positionId || null;
    if (newPosId !== origPosId) {
      payload.positionId = newPosId;
      hasChanges = true;
    }

    const trimmedHireDate = hireDate.trim()
      ? hireDate.trim().substring(0, 10)
      : '';
    const origHireDate = detailedUser?.hireDate
      ? detailedUser.hireDate.substring(0, 10)
      : '';
    if (trimmedHireDate !== origHireDate) {
      payload.hireDate = trimmedHireDate ? trimmedHireDate : null;
      hasChanges = true;
    }

    // Compute profile diff if permission allowed
    if (hasProfilePermission) {
      const origProfile = detailedUser?.profile || {};
      const dirtyProfile: NonNullable<UpdateUserDto['profile']> = {};

      const newPhone = phone.trim() || null;
      const origPhone = origProfile.phone || null;
      if (newPhone !== origPhone) dirtyProfile.phone = newPhone;

      if (avatarFile) {
        dirtyProfile.avatarUrl = avatarFile.name;
        hasChanges = true;
      } else if (removeAvatar && origProfile.avatarUrl) {
        dirtyProfile.avatarUrl = null;
        hasChanges = true;
      } else {
        const newAvatar = avatarUrl.trim() || null;
        const origAvatar = origProfile.avatarUrl || null;
        if (newAvatar !== origAvatar) dirtyProfile.avatarUrl = newAvatar;
      }

      const newIdCard = idCardNumber.trim() || null;
      const origIdCard = origProfile.idCardNumber || null;
      if (newIdCard !== origIdCard) dirtyProfile.idCardNumber = newIdCard;

      const newDob = dateOfBirth.trim()
        ? dateOfBirth.trim().substring(0, 10)
        : null;
      const origDob = origProfile.dateOfBirth
        ? origProfile.dateOfBirth.substring(0, 10)
        : null;
      if (newDob !== origDob) dirtyProfile.dateOfBirth = newDob;

      const newAddress = address.trim() || null;
      const origAddress = origProfile.address || null;
      if (newAddress !== origAddress) dirtyProfile.address = newAddress;

      const newBankAcc = cleanBankAccount || null;
      const origBankAcc = origProfile.bankAccount || null;
      if (newBankAcc !== origBankAcc) dirtyProfile.bankAccount = newBankAcc;

      const newBankName = bankName.trim() || null;
      const origBankName = origProfile.bankName || null;
      if (newBankName !== origBankName) dirtyProfile.bankName = newBankName;

      if (Object.keys(dirtyProfile).length > 0) {
        payload.profile = dirtyProfile;
        hasChanges = true;
      }
    }

    // Only send category_ids if technician, has permission, and user touched the specialties!
    if (
      showSpecialties &&
      isSpecialtiesTouched &&
      (specialtiesError || categoriesError || isFetchingSpecialties)
    ) {
      setErrorMsg(
        'Chưa tải được dữ liệu chuyên môn chính xác. Vui lòng thử lại trước khi thay đổi chuyên môn.',
      );
      return;
    }
    if (showSpecialties && isSpecialtiesTouched) {
      payload.category_ids = selectedCategoryIds;
      hasChanges = true;
    }

    const shiftTemplateChanged =
      isOfficeOrManager && selectedShiftTemplateId !== 'unchanged';

    if (!hasChanges && !shiftTemplateChanged) {
      toast.info('Không có thay đổi nào để lưu');
      onOpenChange(false);
      return;
    }

    try {
      if (hasChanges) {
        await updateMutation.mutateAsync({
          id: user.id,
          dto: payload,
          file: avatarFile,
        });
      }

      if (shiftTemplateChanged && user?.id) {
        try {
          await attendanceApi.assignShiftTemplate(Number(user.id), {
            shift_template_id:
              selectedShiftTemplateId === 'default'
                ? null
                : Number(selectedShiftTemplateId),
          });
          toast.success('Đã cập nhật ca làm việc cho nhân sự.');
        } catch (assignErr) {
          const parsed = parseApiError(assignErr);
          toast.warning(`Chưa đổi được ca làm việc: ${parsed.message}`);
        }
      }

      if (showSpecialties && isSpecialtiesTouched) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.users.specialties(user.id),
        });
      }

      if (currentUser?.id === user.id) {
        try {
          await refreshProfile();
        } catch {
          // ignore
        }
      }
      toast.success('Cập nhật thông tin nhân viên thành công!');
      onSuccess?.();
      onOpenChange(false);
    } catch (e) {
      const error = parseApiError(
        e,
        'Đã có lỗi xảy ra khi cập nhật nhân viên.',
      );

      if (error.code === 'POSITION_ROLE_MISMATCH') {
        setFieldErrors((prev) => ({
          ...prev,
          positionId: 'Chức vụ không thuộc vai trò của nhân sự này.',
        }));
        setErrorMsg('Chức vụ không phù hợp với vai trò của nhân viên.');
      } else if (error.code === 'NOT_TECHNICIAN') {
        setErrorMsg('Tài khoản không phải kỹ thuật viên');
      } else if (error.code === 'FORBIDDEN' || error.status === 403) {
        setErrorMsg('Người thao tác thiếu quyền specialty.manage');
      } else if (error.code === 'CATEGORY_NOT_FOUND') {
        setErrorMsg('Loại dịch vụ không tồn tại');
      } else if (error.code === 'CATEGORY_INACTIVE') {
        setErrorMsg('Loại dịch vụ này đang tắt, không gán được');
      } else if (error.code === 'DUPLICATE_RESOURCE' && error.details?.fields) {
        const errs: Record<string, string> = {};
        for (const f of error.details.fields) {
          if (f === 'email')
            errs.email = 'Email này đã được sử dụng bởi tài khoản khác';
          if (f === 'employeeCode')
            errs.employeeCode = 'Mã nhân viên này đã tồn tại';
        }
        setFieldErrors(errs);
        setErrorMsg(
          'Phát hiện thông tin trùng lặp. Vui lòng kiểm tra lại các trường được đánh dấu.',
        );
      } else {
        setErrorMsg(error.message);
      }
    }
  };

  if (!user) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) onOpenChange(next);
      }}
    >
      <DialogContent
        showCloseButton={!isSubmitting}
        className="max-w-2xl max-h-[90vh] flex flex-col p-0"
      >
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="flex items-center gap-2">
            <Edit3 className="size-5 text-primary" />
            Chỉnh sửa thông tin nhân viên
          </DialogTitle>
          <DialogDescription>
            Cập nhật thông tin công việc và hồ sơ nhân viên. Chỉ các trường có
            thay đổi mới được lưu.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4 px-6 py-2 overflow-y-auto">
          {showSpecialties && (specialtiesError || categoriesError) && (
            <p role="alert" className="text-sm text-destructive">
              Không tải được dữ liệu chuyên môn:{' '}
              {parseApiError(specialtiesError || categoriesError).message}
            </p>
          )}
          {isLoadingDetail ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p className="text-xs">Đang tải thông tin nhân viên...</p>
            </div>
          ) : (
            <>
              {/* Read-only Username banner */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border">
                <div className="flex flex-col">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Tên đăng nhập (Cố định)
                  </span>
                  <span className="font-mono font-bold text-sm text-foreground">
                    {user.username}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground italic">
                  <Info className="size-3.5 shrink-0" />
                  Cố định theo chính sách bảo mật
                </div>
              </div>

              {/* Job Information */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Thông tin công việc
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Full Name */}
                  <div className="flex flex-col gap-1 sm:col-span-2">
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
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs font-semibold">
                      Địa chỉ Email <span className="text-destructive">*</span>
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
                      placeholder="Nhập địa chỉ email"
                      className={`h-9 text-xs ${
                        fieldErrors.email
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                      disabled={isSubmitting}
                    />
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                      Lưu ý: Đổi email sẽ đặt lại email_verified = false (tài khoản cần xác thực lại email mới để sử dụng).
                    </p>
                    {fieldErrors.email && (
                      <span className="text-[11px] text-destructive">
                        {fieldErrors.email}
                      </span>
                    )}
                  </div>

                  {/* Employee Code */}
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs font-semibold">
                      Mã nhân viên
                    </Label>
                    <Input
                      value={employeeCode}
                      onChange={(e) => {
                        setEmployeeCode(e.target.value.toUpperCase());
                        if (fieldErrors.employeeCode) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            employeeCode: '',
                          }));
                        }
                      }}
                      placeholder="Để trống nếu không gán mã"
                      className={`font-mono text-xs h-9 ${
                        fieldErrors.employeeCode
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                      disabled={isSubmitting}
                    />
                    {fieldErrors.employeeCode && (
                      <span className="text-[11px] text-destructive">
                        {fieldErrors.employeeCode}
                      </span>
                    )}
                  </div>

                  {/* Department */}
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs font-semibold">Phòng ban</Label>
                    <Input
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="VD: Kinh doanh, Kỹ thuật..."
                      className="h-9 text-xs"
                      disabled={isSubmitting}
                    />
                  </div>

                  {/* Position Dropdown */}
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs font-semibold">Chức vụ</Label>
                    <Select
                      value={positionId || 'none'}
                      onValueChange={(val) =>
                        setPositionId(val === 'none' ? '' : val)
                      }
                      disabled={isSubmitting}
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue placeholder="Chọn chức vụ" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none" className="text-xs">
                          -- Chưa gán chức vụ --
                        </SelectItem>
                        {positions.map((pos) => (
                          <SelectItem
                            key={pos.id}
                            value={String(pos.id)}
                            className="text-xs"
                          >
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

                  {/* Shift Template Dropdown for MANAGER / OFFICE_STAFF */}
                  {isOfficeOrManager && (
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs font-semibold">
                        Ca làm việc (Ca mẫu văn phòng)
                      </Label>
                      <Select
                        value={selectedShiftTemplateId}
                        onValueChange={setSelectedShiftTemplateId}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue placeholder="-- Theo ca mặc định / đã gán --" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unchanged" className="text-xs">
                            -- Theo ca mặc định / đã gán --
                          </SelectItem>
                          <SelectItem value="default" className="text-xs">
                            Áp dụng ca mặc định hệ thống
                          </SelectItem>
                          {shiftTemplates
                            .filter((t) => t.is_active)
                            .map((tpl) => (
                              <SelectItem
                                key={tpl.shift_template_id}
                                value={String(tpl.shift_template_id)}
                                className="text-xs"
                              >
                                {tpl.template_name} ({tpl.start_time} – {tpl.end_time})
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <span className="text-[11px] text-muted-foreground">
                        Chỉ áp dụng cho Quản lý & Nhân viên văn phòng
                      </span>
                    </div>
                  )}

                  {/* Hire Date */}
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs font-semibold">
                      Ngày vào làm
                    </Label>
                    <DatePicker
                      value={hireDate}
                      onChange={setHireDate}
                      className="h-9 text-xs"
                      clearable
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </div>

              {/* Technician Specialties Selection Box */}
              {showSpecialties && (
                <div className="p-3.5 rounded-xl border border-primary/30 bg-primary/5 space-y-3 animate-in fade-in-50 duration-200">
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
                          Chỉ định các loại thiết bị / loại dịch vụ kỹ thuật
                          viên đủ điều kiện phụ trách.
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
                        disabled={isSubmitting}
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
                          disabled={isSubmitting}
                        >
                          Bỏ chọn
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Categories Grid */}
                  {isLoadingCategories || isLoadingSpecialties ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                      <Loader2 className="size-4 animate-spin text-primary" />
                      Đang tải chuyên môn kỹ thuật...
                    </div>
                  ) : categoriesToDisplay.length === 0 ? (
                    <div className="p-3 rounded-lg bg-muted/30 border border-dashed text-center text-xs text-muted-foreground italic">
                      Chưa có Loại dịch vụ nào đang hoạt động trong hệ thống.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                      {categoriesToDisplay.map((cat) => {
                        const isChosen = isCategorySelected(cat);
                        return (
                          <div
                            key={String(cat.category_id)}
                            onClick={() =>
                              !isSubmitting && handleToggleCategory(cat)
                            }
                            className={`flex items-center gap-2.5 p-2 rounded-xl border cursor-pointer select-none transition-all ${
                              isChosen
                                ? 'bg-primary/10 border-primary text-primary font-medium shadow-xs'
                                : 'bg-background hover:bg-muted/40 border-border text-foreground'
                            } ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            <div className="shrink-0">
                              <CategoryIcon
                                name={cat.icon || cat.type_icon}
                                color={cat.color_icon}
                                className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg"
                                iconClassName="size-3.5"
                              />
                            </div>
                            <span className="text-xs truncate flex-1">
                              {cat.category_name}
                            </span>
                            {isChosen && (
                              <div className="size-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                                <span className="text-[10px] leading-none">
                                  ✓
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Personal & Banking Profile - Conditionally shown ONLY if 'profile' in user */}
              {hasProfilePermission ? (
                <div className="pt-2 border-t border-border space-y-3">
                  <div
                    onClick={() => setShowProfileFields((prev) => !prev)}
                    className="flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border cursor-pointer select-none hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <CreditCard className="size-4 text-primary" />
                      <span className="text-xs font-semibold text-foreground">
                        Thông tin cá nhân & Ngân hàng
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        (user_profiles:view_private)
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-6 p-0 text-muted-foreground"
                    >
                      {showProfileFields ? (
                        <ChevronUp className="size-4" />
                      ) : (
                        <ChevronDown className="size-4" />
                      )}
                    </Button>
                  </div>

                  {showProfileFields && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-card border border-border">
                      {/* Phone */}
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <Phone className="size-3.5 text-muted-foreground" />
                          Số điện thoại
                        </Label>
                        <Input
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            if (fieldErrors.phone) {
                              setFieldErrors((prev) => ({
                                ...prev,
                                phone: '',
                              }));
                            }
                          }}
                          placeholder="VD: 09... hoặc +84..."
                          className={`h-9 text-xs font-mono ${
                            fieldErrors.phone
                              ? 'border-destructive focus-visible:ring-destructive/30'
                              : ''
                          }`}
                          disabled={isSubmitting}
                        />
                        {fieldErrors.phone && (
                          <span className="text-[11px] text-destructive">
                            {fieldErrors.phone}
                          </span>
                        )}
                      </div>

                      {/* Avatar Upload */}
                      <div className="flex flex-col gap-1.5">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <ImageIcon className="size-3.5 text-muted-foreground" />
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
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display =
                                    'none';
                                }}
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
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isSubmitting}
                              >
                                <Upload className="size-3.5" />
                                {avatarFile || avatarPreview
                                  ? 'Đổi ảnh khác'
                                  : 'Tải ảnh từ máy lên'}
                              </Button>
                              {(avatarFile || avatarPreview) && (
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
                            ) : avatarPreview ? (
                              <span className="text-[10px] text-muted-foreground">
                                Đang dùng ảnh đại diện hiện tại. Nhấn để thay
                                đổi hoặc xóa.
                              </span>
                            ) : (
                              <span className="text-[10px] text-muted-foreground">
                                Hỗ trợ JPG, PNG, WebP (tối đa 5 MB). Có thể để
                                trống và cập nhật sau.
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

                      {/* ID Card / Citizen Card */}
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <CreditCard className="size-3.5 text-muted-foreground" />
                          Số CCCD / CMND
                        </Label>
                        <Input
                          value={idCardNumber}
                          onChange={(e) => {
                            setIdCardNumber(e.target.value);
                            if (fieldErrors.idCardNumber) {
                              setFieldErrors((prev) => ({
                                ...prev,
                                idCardNumber: '',
                              }));
                            }
                          }}
                          placeholder="9 hoặc 12 chữ số"
                          maxLength={12}
                          className={`h-9 text-xs font-mono ${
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

                      {/* Date of Birth */}
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs font-semibold">
                          Ngày sinh
                        </Label>
                        <DatePicker
                          value={dateOfBirth}
                          onChange={(v) => {
                            setDateOfBirth(v);
                            if (fieldErrors.dateOfBirth) {
                              setFieldErrors((prev) => ({
                                ...prev,
                                dateOfBirth: '',
                              }));
                            }
                          }}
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

                      {/* Address */}
                      <div className="flex flex-col gap-1 sm:col-span-2">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <MapPin className="size-3.5 text-muted-foreground" />
                          Địa chỉ thường trú
                        </Label>
                        <Input
                          value={address}
                          onChange={(e) => {
                            setAddress(e.target.value);
                            if (fieldErrors.address) {
                              setFieldErrors((prev) => ({
                                ...prev,
                                address: '',
                              }));
                            }
                          }}
                          placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố..."
                          className={`h-9 text-xs ${
                            fieldErrors.address
                              ? 'border-destructive focus-visible:ring-destructive/30'
                              : ''
                          }`}
                          disabled={isSubmitting}
                        />
                        {fieldErrors.address && (
                          <span className="text-[11px] text-destructive">
                            {fieldErrors.address}
                          </span>
                        )}
                      </div>

                      {/* Bank Account */}
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <Building className="size-3.5 text-muted-foreground" />
                          Số tài khoản ngân hàng
                        </Label>
                        <Input
                          value={bankAccount}
                          onChange={(e) => {
                            setBankAccount(e.target.value);
                            if (fieldErrors.bankAccount) {
                              setFieldErrors((prev) => ({
                                ...prev,
                                bankAccount: '',
                              }));
                            }
                          }}
                          placeholder="Chỉ nhập số (6 - 30 ký tự)"
                          className={`h-9 text-xs font-mono ${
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

                      {/* Bank Name */}
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <Landmark className="size-3.5 text-muted-foreground" />
                          Tên ngân hàng
                        </Label>
                        <Input
                          value={bankName}
                          onChange={(e) => {
                            setBankName(e.target.value);
                            if (fieldErrors.bankName) {
                              setFieldErrors((prev) => ({
                                ...prev,
                                bankName: '',
                              }));
                            }
                          }}
                          placeholder="VD: Vietcombank, Techcombank, MB..."
                          className={`h-9 text-xs ${
                            fieldErrors.bankName
                              ? 'border-destructive focus-visible:ring-destructive/30'
                              : ''
                          }`}
                          disabled={isSubmitting}
                        />
                        {fieldErrors.bankName && (
                          <span className="text-[11px] text-destructive">
                            {fieldErrors.bankName}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}

              {errorMsg && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </>
          )}
        </DialogBody>

        <DialogFooter className="p-6 pt-3 flex gap-2 border-t border-border">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Hủy
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || isLoadingDetail}
            className="gap-1.5"
          >
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            Xác nhận & Lưu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

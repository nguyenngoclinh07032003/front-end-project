import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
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
  useUpdateUser,
  useUpdateUserStatus,
  useUserDetail,
} from '../api';
import { updateUserSchema } from '../schemas';
import { EmploymentStatus, UpdateUserDto, UserListItem } from '../types';

interface Props {
  user: UserListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function UserEditDialog({ user, open, onOpenChange, onSuccess }: Props) {
  // Basic user fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [department, setDepartment] = useState('');
  const [positionId, setPositionId] = useState<string>('');
  const [hireDate, setHireDate] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState<
    EmploymentStatus | ''
  >('');

  // Profile fields
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [idCardNumber, setIdCardNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankName, setBankName] = useState('');

  // Profile visibility permission & collapse state
  const [hasProfilePermission, setHasProfilePermission] = useState(false);
  const [showProfileFields, setShowProfileFields] = useState(true);
  /** Baseline record used to compute the PATCH diff (detail, or table row as fallback) */
  const [detailedUser, setDetailedUser] = useState<UserListItem | null>(null);

  const updateMutation = useUpdateUser();
  const statusMutation = useUpdateUserStatus();
  const isSubmitting = updateMutation.isPending || statusMutation.isPending;
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Shared positions cache
  const { data: positions = [] } = usePositions({ enabled: open });

  // Full user record (includes `profile` only when caller has permission)
  const {
    data: detail,
    isFetching: isFetchingDetail,
    isError: isDetailError,
  } = useUserDetail(user?.id, { enabled: open && Boolean(user) });

  // Fill the form ONCE per opening, so a background refetch never wipes in-progress edits
  const [filledForUserId, setFilledForUserId] = useState<number | null>(null);
  useEffect(() => {
    if (!open) setFilledForUserId(null);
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
    setEmploymentStatus(data.employmentStatus || '');
    setPositionId(data.positionId ? String(data.positionId) : '');
    setHireDate(data.hireDate ? data.hireDate.substring(0, 10) : '');

    // Check if profile key exists in response (Section 4.2 of specification)
    const hasPerm = Boolean(detail) && 'profile' in data;
    setHasProfilePermission(hasPerm);

    const profile = hasPerm ? data.profile : null;
    setPhone(profile?.phone || '');
    setAvatarUrl(profile?.avatarUrl || '');
    setIdCardNumber(profile?.idCardNumber || '');
    setDateOfBirth(
      profile?.dateOfBirth ? profile.dateOfBirth.substring(0, 10) : '',
    );
    setAddress(profile?.address || '');
    setBankAccount(profile?.bankAccount || '');
    setBankName(profile?.bankName || '');
  }, [open, user, detail, isDetailError, isFetchingDetail, filledForUserId]);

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
          email: 'Email is required and cannot be deleted',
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

      const newAvatar = avatarUrl.trim() || null;
      const origAvatar = origProfile.avatarUrl || null;
      if (newAvatar !== origAvatar) dirtyProfile.avatarUrl = newAvatar;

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

    const statusChanged = Boolean(
      employmentStatus && employmentStatus !== detailedUser?.employmentStatus,
    );
    if (!hasChanges && !statusChanged) {
      toast.info('No changes to save');
      onOpenChange(false);
      return;
    }

    try {
      if (hasChanges) {
        await updateMutation.mutateAsync({ id: user.id, dto: payload });
        // Retain the saved baseline if the separate status request fails.
        setDetailedUser((prev) =>
          prev
            ? {
                ...prev,
                ...payload,
                fullName: payload.fullName ?? prev.fullName,
                profile: payload.profile
                  ? { ...prev.profile, ...payload.profile }
                  : prev.profile,
              }
            : prev,
        );
      }
      if (statusChanged && employmentStatus) {
        try {
          await statusMutation.mutateAsync({
            id: user.id,
            dto: { employmentStatus },
          });
        } catch (err) {
          setErrorMsg(
            (hasChanges
              ? 'Thông tin nhân viên đã lưu, nhưng trạng thái làm việc chưa cập nhật. '
              : '') + parseApiError(err).message,
          );
          return;
        }
      }
      toast.success('Employee updated successfully!');
      onSuccess?.();
      onOpenChange(false);
    } catch (e) {
      const error = parseApiError(
        e,
        'An error occurred while updating the employee.',
      );

      if (error.code === 'DUPLICATE_RESOURCE' && error.details?.fields) {
        const errs: Record<string, string> = {};
        for (const f of error.details.fields) {
          if (f === 'email')
            errs.email = 'This email is already in use by another account';
          if (f === 'employeeCode')
            errs.employeeCode = 'This employee code is already in use';
        }
        setFieldErrors(errs);
        setErrorMsg(
          'Duplicate information detected. Please check the highlighted fields.',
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
            Edit Employee Details
          </DialogTitle>
          <DialogDescription>
            Update job information and employee profile. Only changed fields
            will be submitted.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4 px-6 py-2 overflow-y-auto">
          {isLoadingDetail ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p className="text-xs">Loading employee details...</p>
            </div>
          ) : (
            <>
              {/* Read-only Username banner */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border">
                <div className="flex flex-col">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Username (Immutable)
                  </span>
                  <span className="font-mono font-bold text-sm text-foreground">
                    {user.username}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground italic">
                  <Info className="size-3.5 shrink-0" />
                  Fixed per security policy
                </div>
              </div>

              {/* Job Information */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Job Information
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Full Name */}
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <Label className="text-xs font-semibold">
                      Full Name <span className="text-destructive">*</span>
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
                      Email Address <span className="text-destructive">*</span>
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
                      placeholder="Enter email address"
                      className={`h-9 text-xs ${
                        fieldErrors.email
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                      disabled={isSubmitting}
                    />
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                      Changing someone's email changes their sign-in account.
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
                      Employee Code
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
                      placeholder="Leave blank to clear code"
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
                    <Label className="text-xs font-semibold">Department</Label>
                    <Input
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g. Sales, Engineering..."
                      className="h-9 text-xs"
                      disabled={isSubmitting}
                    />
                  </div>

                  {/* Position Dropdown */}
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs font-semibold">Position</Label>
                    <Select
                      value={positionId || 'none'}
                      onValueChange={(val) =>
                        setPositionId(val === 'none' ? '' : val)
                      }
                      disabled={isSubmitting}
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue placeholder="Select a position" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none" className="text-xs">
                          -- No position assigned --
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
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label className="text-xs font-semibold">
                      Trạng thái làm việc
                    </Label>
                    <Select
                      value={employmentStatus}
                      onValueChange={(value) =>
                        setEmploymentStatus(value as EmploymentStatus)
                      }
                      disabled={isSubmitting || !detailedUser?.employmentStatus}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Chưa có dữ liệu trạng thái" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Đang làm việc</SelectItem>
                        <SelectItem value="on_leave">Nghỉ phép</SelectItem>
                        <SelectItem value="terminated">Đã nghỉ việc</SelectItem>
                      </SelectContent>
                    </Select>
                    {employmentStatus === 'terminated' && (
                      <p className="text-xs text-destructive">
                        Chọn đã nghỉ việc có thể làm tài khoản bị chặn đăng nhập
                        theo quy tắc backend.
                      </p>
                    )}
                  </div>
                  {/* Hire Date */}
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <Label className="text-xs font-semibold">Hire Date</Label>
                    <DatePicker
                      value={hireDate}
                      onChange={setHireDate}
                      className="h-9 text-xs max-w-xs"
                      clearable
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </div>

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
                        Personal & Banking Profile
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
                          Phone Number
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
                          placeholder="e.g. 09... or +84..."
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

                      {/* Avatar URL */}
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <ImageIcon className="size-3.5 text-muted-foreground" />
                          Avatar URL
                        </Label>
                        <Input
                          value={avatarUrl}
                          onChange={(e) => {
                            setAvatarUrl(e.target.value);
                            if (fieldErrors.avatarUrl) {
                              setFieldErrors((prev) => ({
                                ...prev,
                                avatarUrl: '',
                              }));
                            }
                          }}
                          placeholder="https://.../avatar.jpg"
                          className={`h-9 text-xs ${
                            fieldErrors.avatarUrl
                              ? 'border-destructive focus-visible:ring-destructive/30'
                              : ''
                          }`}
                          disabled={isSubmitting}
                        />
                        {fieldErrors.avatarUrl && (
                          <span className="text-[11px] text-destructive">
                            {fieldErrors.avatarUrl}
                          </span>
                        )}
                      </div>

                      {/* ID Card / Citizen Card */}
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <CreditCard className="size-3.5 text-muted-foreground" />
                          National ID / Citizen Card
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
                          placeholder="9 or 12 digits"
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
                          Date of Birth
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
                          Residential Address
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
                          placeholder="Street address, ward, district, city..."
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
                          Bank Account Number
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
                          placeholder="Digits only (6 - 30 digits)"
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
                          Bank Name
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
                          placeholder="e.g. Vietcombank, Techcombank, Chase..."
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
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || isLoadingDetail}
            className="gap-1.5"
          >
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

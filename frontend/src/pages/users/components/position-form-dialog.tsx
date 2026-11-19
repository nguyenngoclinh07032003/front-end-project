import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Briefcase, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { positionFormSchema } from '../schemas';
import { Position } from '../types';
import {
  useCreatePosition,
  useUpdatePosition,
  useRoleOptions,
  type CreatePositionDto,
  type UpdatePositionDto,
} from '../api';

interface Props {
  position: Position | null; // null for Create, Position for Edit
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  canSeeSalary?: boolean;
}

export function PositionFormDialog({
  position,
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const isEdit = Boolean(position);

  // Form states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [roleId, setRoleId] = useState<string>('none');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const createMutation = useCreatePosition();
  const updateMutation = useUpdatePosition();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  // Available roles for assignment
  const { data: roles = [], isLoading: isLoadingRoles } = useRoleOptions({
    enabled: open,
  });

  // Filter roles: only internal roles (ADMIN, MANAGER, OFFICE_STAFF, TECHNICIAN)
  const assignableRoles = useMemo(() => {
    return roles.filter((r) => {
      const code = (r.name || '').toUpperCase();
      return (
        code.includes('ADMIN') ||
        code.includes('MANAGER') ||
        code.includes('OFFICE') ||
        code.includes('TECH')
      );
    });
  }, [roles]);

  // Initialize or reset form when modal opens or position changes
  useEffect(() => {
    if (open) {
      if (position) {
        setName(position.name || '');
        setDescription(position.description || '');
        setRoleId(position.roleId ? String(position.roleId) : 'none');
      } else {
        setName('');
        setDescription('');
        setRoleId('none');
      }
      setFieldErrors({});
    }
  }, [open, position]);

  // Check if form is dirty
  const isDirty = useMemo(() => {
    if (!isEdit) {
      return (
        Boolean(name.trim()) ||
        Boolean(description.trim()) ||
        roleId !== 'none'
      );
    }

    if (!position) return false;

    const origName = position.name || '';
    const origDesc = position.description || '';
    const origRoleId = position.roleId ? String(position.roleId) : 'none';

    const nameChanged = name.trim() !== origName;
    const descChanged = description.trim() !== origDesc;
    const roleChanged = roleId !== origRoleId;

    return nameChanged || descChanged || roleChanged;
  }, [isEdit, position, name, description, roleId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDirty || isSubmitting) return;

    setFieldErrors({});

    const selectedRoleIdNumber = roleId !== 'none' ? Number(roleId) : null;

    // 1. Validate with Zod
    const validationResult = positionFormSchema.safeParse({
      name: name.trim(),
      description: description.trim() ? description.trim() : null,
      roleId: selectedRoleIdNumber,
    });

    if (!validationResult.success) {
      const errors: Record<string, string> = {};
      for (const issue of validationResult.error.issues) {
        const fieldName = issue.path[0] as string;
        if (!errors[fieldName]) {
          errors[fieldName] = issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }

    try {
      if (!isEdit) {
        // POST /users/positions
        const payload: CreatePositionDto = {
          name: name.trim(),
          roleId: selectedRoleIdNumber,
        };

        if (description.trim()) {
          payload.description = description.trim();
        }

        await createMutation.mutateAsync(payload);
        toast.success(`Đã thêm chức vụ "${name.trim()}" thành công`);
      } else if (position) {
        // PATCH /users/positions/:id
        const patchBody: UpdatePositionDto = {};

        const origName = position.name || '';
        const origDesc = position.description || '';
        const origRoleId = position.roleId ?? null;

        if (name.trim() !== origName) {
          patchBody.name = name.trim();
        }

        if (description.trim() !== origDesc) {
          patchBody.description =
            description.trim().length > 0 ? description.trim() : null;
        }

        if (selectedRoleIdNumber !== origRoleId) {
          patchBody.roleId = selectedRoleIdNumber;
        }

        if (Object.keys(patchBody).length === 0) {
          toast.info('Không có thay đổi nào để lưu.');
          return;
        }

        await updateMutation.mutateAsync({ id: position.id, dto: patchBody });
        toast.success(`Đã cập nhật chức vụ "${name.trim()}" thành công`);
      }

      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      const error = parseApiError(err, 'Có lỗi xảy ra khi lưu chức vụ.');

      if (error.code === 'DUPLICATE_RESOURCE' || error.status === 409) {
        setFieldErrors((prev) => ({
          ...prev,
          name: 'Tên chức vụ này đã tồn tại trong hệ thống. Vui lòng chọn tên khác.',
        }));
      } else if (error.code === 'POSITION_IN_USE_BY_OTHER_ROLE') {
        setFieldErrors((prev) => ({
          ...prev,
          roleId:
            'Đang có nhân viên thuộc vai trò khác giữ chức vụ này, không thể đổi vai trò.',
        }));
      } else if (error.code === 'POSITION_ROLE_INVALID') {
        setFieldErrors((prev) => ({
          ...prev,
          roleId: 'Vai trò đã chọn không hợp lệ cho chức vụ.',
        }));
      } else if (
        error.code === 'POSITION_NOTHING_TO_UPDATE' ||
        error.status === 422
      ) {
        toast.warning('Không có thay đổi nào để cập nhật.');
      } else if (error.status === 400 && error.errors) {
        setFieldErrors(error.errors);
      } else {
        toast.error(error.message);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <Briefcase className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">
                {isEdit ? 'Chỉnh sửa chức vụ' : 'Thêm chức vụ mới'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {isEdit
                  ? `Chỉnh sửa thông tin định nghĩa chức vụ "${position?.name}"`
                  : 'Định nghĩa tên chức vụ và vai trò tương ứng trong công ty'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4 py-4">
            {/* Tên chức vụ */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="position-name" className="text-xs font-semibold">
                Tên chức vụ <span className="text-destructive">*</span>
              </Label>
              <Input
                id="position-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) {
                    setFieldErrors((prev) => ({ ...prev, name: '' }));
                  }
                }}
                placeholder="VD: Quản lý chi nhánh, Kỹ thuật viên bảo trì..."
                maxLength={50}
                className={`h-9 text-xs ${
                  fieldErrors.name
                    ? 'border-destructive focus-visible:ring-destructive/30'
                    : ''
                }`}
                disabled={isSubmitting}
                autoFocus
              />
              <div className="flex items-center justify-between text-[11px]">
                {fieldErrors.name ? (
                  <span className="text-destructive">{fieldErrors.name}</span>
                ) : (
                  <span className="text-muted-foreground/60">
                    Tối đa 50 ký tự, không trùng lặp
                  </span>
                )}
                <span className="text-muted-foreground/60 font-mono">
                  {name.length}/50
                </span>
              </div>
            </div>

            {/* Thuộc Role */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="position-role" className="text-xs font-semibold">
                Thuộc vai trò (Role)
              </Label>
              <Select
                value={roleId}
                onValueChange={(val) => {
                  setRoleId(val);
                  if (fieldErrors.roleId) {
                    setFieldErrors((prev) => ({ ...prev, roleId: '' }));
                  }
                }}
                disabled={isSubmitting || isLoadingRoles}
              >
                <SelectTrigger id="position-role" className="h-9 text-xs">
                  <SelectValue placeholder="Chọn vai trò liên kết" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">
                    -- Không gắn (Dùng chung cho mọi role) --
                  </SelectItem>
                  {assignableRoles.map((r) => (
                    <SelectItem key={r.id} value={String(r.id)}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.roleId ? (
                <span className="text-destructive text-[11px]">
                  {fieldErrors.roleId}
                </span>
              ) : (
                <span className="text-muted-foreground/60 text-[11px]">
                  Chức vụ này chỉ có thể gán cho nhân viên thuộc vai trò được chọn
                </span>
              )}
            </div>

            {/* Mô tả */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold flex items-center justify-between">
                <span>Mô tả chức vụ</span>
                <span className="text-[10px] text-muted-foreground font-normal">
                  (Tùy chọn)
                </span>
              </Label>
              <Textarea
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (fieldErrors.description) {
                    setFieldErrors((prev) => ({ ...prev, description: '' }));
                  }
                }}
                placeholder="Mô tả tóm tắt nhiệm vụ và trách nhiệm của vị trí..."
                maxLength={1000}
                rows={3}
                className={`text-xs resize-none ${
                  fieldErrors.description
                    ? 'border-destructive focus-visible:ring-destructive/30'
                    : ''
                }`}
                disabled={isSubmitting}
              />
              <div className="flex items-center justify-between text-[11px]">
                {fieldErrors.description ? (
                  <span className="text-destructive">
                    {fieldErrors.description}
                  </span>
                ) : (
                  <span className="text-muted-foreground/60">
                    Tối đa 1000 ký tự
                  </span>
                )}
                <span className="text-muted-foreground/60 font-mono">
                  {description.length}/1000
                </span>
              </div>
            </div>
          </DialogBody>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!isDirty || isSubmitting}
              className="text-xs gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Save className="size-3.5" />
                  <span>{isEdit ? 'Cập nhật' : 'Tạo chức vụ'}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

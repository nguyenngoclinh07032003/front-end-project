import { useEffect, useMemo, useRef, useState } from 'react';
import { useActiveCategoriesQuery } from '@/pages/services/api/services.queries';
import { CategoryIcon } from '@/pages/services/category-icon';
import type { CategoryListItem } from '@/schemas/service-category.schemas';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { queryKeys } from '@/lib/query-keys';
import { usePermission } from '@/hooks/use-permission';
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
import {
  useRoleOptions,
  usersApi,
  useTechnicianSpecialties,
  useUpdateUserRoles,
} from '../api';
import { formatRoleName, UserListItem } from '../types';
import { isTechnicianRoleName } from './user-create-dialog';

interface Props {
  user: UserListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function UserRolesDialog({
  user,
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const queryClient = useQueryClient();
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);

  const rolesMutation = useUpdateUserRoles();
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [roleBaseline, setRoleBaseline] = useState<number[]>([]);
  const [specialtiesTouched, setSpecialtiesTouched] = useState(false);
  const isSubmitting = saving || rolesMutation.isPending;
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch available roles
  const { data: roles = [], isLoading: isLoadingRoles } = useRoleOptions({
    enabled: open,
  });

  const isTechnicianSelected = selectedRoleIds.some((id) => {
    const role = roles.find((r) => r.id === id);
    return role ? isTechnicianRoleName(role.name) : false;
  });

  const { canManageSpecialties } = usePermission();
  const showSpecialties = isTechnicianSelected && canManageSpecialties;

  // Fetch active service categories
  const {
    data: activeCategories = [],
    isLoading: isLoadingCategories,
    error: categoriesError,
  } = useActiveCategoriesQuery(open && showSpecialties);

  const categoriesToDisplay: CategoryListItem[] = activeCategories;
  const {
    data: serverSpecialties,
    error: specialtiesError,
    isFetching: fetchingSpecialties,
  } = useTechnicianSpecialties(user?.id, {
    enabled:
      open &&
      showSpecialties &&
      Boolean(user?.roles.some((role) => isTechnicianRoleName(role.name))),
  });

  useEffect(() => {
    if (!user || !open) {
      setSelectedRoleIds([]);
      setSelectedSpecialties([]);
      setErrorMsg('');
      return;
    }

    const initialIds = (user.roles || []).map((r) => r.id);
    setSelectedRoleIds(initialIds);
    setErrorMsg('');
    setSelectedSpecialties([]);
    setSpecialtiesTouched(false);
    setRoleBaseline(initialIds);
  }, [user, open]);

  useEffect(() => {
    if (
      open &&
      !specialtiesTouched &&
      serverSpecialties !== undefined &&
      !fetchingSpecialties &&
      !specialtiesError
    ) {
      setSelectedSpecialties(serverSpecialties.map((item) => item.category_id));
    }
  }, [
    open,
    specialtiesTouched,
    serverSpecialties,
    fetchingSpecialties,
    specialtiesError,
  ]);

  const toggleRole = (roleId: number) => {
    setSelectedRoleIds((prev) =>
      prev.includes(roleId)
        ? prev.filter((id) => id !== roleId)
        : [...prev, roleId],
    );
  };

  const isCategorySelected = (cat: CategoryListItem) => {
    return selectedSpecialties.some((spec) => String(cat.category_id) === spec);
  };

  const handleToggleCategory = (cat: CategoryListItem) => {
    if (
      fetchingSpecialties ||
      specialtiesError ||
      categoriesError ||
      isSubmitting
    )
      return;
    setSpecialtiesTouched(true);
    const isCurrentlySelected = isCategorySelected(cat);
    if (isCurrentlySelected) {
      // Bỏ chọn: xóa bất kỳ chuyên môn nào đang khớp với danh mục này
      setSelectedSpecialties((prev) =>
        prev.filter((spec) => String(cat.category_id) !== spec),
      );
    } else {
      // Chọn: lưu tên Loại dịch vụ chính thức
      setSelectedSpecialties((prev) => [...prev, String(cat.category_id)]);
    }
  };

  const handleSelectAllCategories = () => {
    if (
      fetchingSpecialties ||
      specialtiesError ||
      categoriesError ||
      isSubmitting
    )
      return;
    setSpecialtiesTouched(true);
    setSelectedSpecialties(
      categoriesToDisplay.map((c) => String(c.category_id)),
    );
  };

  const handleClearAllCategories = () => {
    if (
      fetchingSpecialties ||
      specialtiesError ||
      categoriesError ||
      isSubmitting
    )
      return;
    setSpecialtiesTouched(true);
    setSelectedSpecialties([]);
  };

  const selectedCategoryCount = categoriesToDisplay.filter((category) =>
    selectedSpecialties.includes(String(category.category_id)),
  ).length;

  const unmappedSpecialties = useMemo(() => {
    return selectedSpecialties.filter(
      (spec) =>
        !categoriesToDisplay.some((cat) => String(cat.category_id) === spec),
    );
  }, [categoriesToDisplay, selectedSpecialties]);

  const handleSave = async () => {
    if (!user || savingRef.current) return;
    if (
      showSpecialties &&
      (fetchingSpecialties || specialtiesError || categoriesError)
    ) {
      setErrorMsg(
        'Chưa tải được dữ liệu chuyên môn. Vui lòng thử lại trước khi lưu.',
      );
      return;
    }
    const addedRoleIds = selectedRoleIds.filter(
      (id) => !roleBaseline.includes(id),
    );
    const removedRoleIds = roleBaseline.filter(
      (id) => !selectedRoleIds.includes(id),
    );
    const roleChanged = addedRoleIds.length > 0 || removedRoleIds.length > 0;
    if (!roleChanged && !(showSpecialties && specialtiesTouched)) {
      onOpenChange(false);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setErrorMsg('');
    let roleSaved = false;
    try {
      if (roleChanged) {
        const roleRes = await rolesMutation.mutateAsync({
          userId: user.id,
          addRoleIds: addedRoleIds,
          removeRoleIds: removedRoleIds,
        });
        setRoleBaseline(selectedRoleIds);
        roleSaved = true;

        if (roleRes?.positionCleared) {
          toast.warning(
            'Chức vụ cũ không thuộc role mới đã bị bỏ, hãy chọn chức vụ mới cho nhân viên.',
          );
        }
      }
      if (showSpecialties && specialtiesTouched) {
        await usersApi.updateTechnicianSpecialties(
          user.id,
          selectedSpecialties,
        );
        await queryClient.invalidateQueries({
          queryKey: queryKeys.users.specialties(user.id),
        });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
        queryClient.invalidateQueries({ queryKey: ['dispatch'] }),
      ]);
      toast.success('Đã lưu thay đổi vào máy chủ.');
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      setErrorMsg(
        (roleSaved
          ? 'Vai trò đã lưu, nhưng chuyên môn chưa lưu thành công. '
          : '') + parseApiError(error).message,
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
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
      <DialogContent showCloseButton={!isSubmitting} className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            Gán vai trò & quyền hạn
          </DialogTitle>
          <DialogDescription>
            Cấu hình vai trò hệ thống cho{' '}
            <strong className="text-foreground">{user.fullName}</strong> (@
            {user.username}).
          </DialogDescription>
        </DialogHeader>

        {(specialtiesError || categoriesError) && showSpecialties && (
          <p role="alert" className="text-sm text-destructive">
            Không tải được dữ liệu chuyên môn:{' '}
            {parseApiError(specialtiesError || categoriesError).message}
          </p>
        )}
        <DialogBody className="space-y-4 py-2">
          {/* Real-time effect banner */}
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-primary text-xs flex items-start gap-2.5">
            <Sparkles className="size-4 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              Quyền hạn có hiệu lực ngay trong yêu cầu tiếp theo của nhân viên
              qua Redis Cache. Không yêu cầu đăng xuất.
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Danh sách vai trò
              </span>
              <span className="text-[11px] text-muted-foreground font-medium">
                Đã chọn {selectedRoleIds.length} vai trò
              </span>
            </div>

            {isLoadingRoles ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Đang tải danh sách
                vai trò...
              </div>
            ) : roles.length === 0 ? (
              <div className="p-4 rounded-lg bg-muted/30 text-center text-xs text-muted-foreground italic">
                Chưa có vai trò nào trong hệ thống.
              </div>
            ) : (
              <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                {roles.map((role) => {
                  const isSelected = selectedRoleIds.includes(role.id);
                  const isTech = isTechnicianRoleName(role.name);
                  return (
                    <div
                      key={role.id}
                      onClick={() => toggleRole(role.id)}
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-primary/10 border-primary/40 shadow-xs'
                          : 'bg-background hover:bg-muted/40 border-border'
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
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                          {formatRoleName(role.name)}
                          {isTech && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium border border-amber-500/20">
                              Kỹ thuật viên
                            </span>
                          )}
                        </span>
                        {role.description && (
                          <span className="text-[11px] text-muted-foreground leading-relaxed">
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
              <div className="mt-2 p-3.5 rounded-xl border border-primary/30 bg-primary/5 space-y-3 animate-in fade-in-50 duration-200">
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
                        Chỉ định các loại thiết bị / loại dịch vụ kỹ thuật viên
                        đủ điều kiện phụ trách.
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
                    {selectedSpecialties.length > 0 && (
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
                    Chưa có Loại dịch vụ nào đang hoạt động trong hệ thống.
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

                {/* Unmapped Legacy Specialties */}
                {unmappedSpecialties.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-primary/10">
                    <span className="text-[11px] text-muted-foreground me-1 font-medium">
                      Chuyên môn cũ chưa chuẩn hóa:
                    </span>
                    {unmappedSpecialties.map((spec) => (
                      <span
                        key={spec}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[11px] font-medium border border-amber-500/30"
                      >
                        {spec}
                        <button
                          type="button"
                          onClick={() => {
                            setSpecialtiesTouched(true);
                            setSelectedSpecialties((prev) =>
                              prev.filter((s) => s !== spec),
                            );
                          }}
                          className="hover:text-destructive cursor-pointer"
                          title="Xóa chuyên môn này"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedRoleIds.length === 0 && (
            <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
              <AlertCircle className="size-4 text-amber-500 shrink-0" />
              <span>
                Cảnh báo: Nếu bỏ chọn tất cả vai trò, người dùng này sẽ không
                thấy menu điều hướng nào khi đăng nhập.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
              {errorMsg}
            </div>
          )}
        </DialogBody>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Hủy
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSubmitting}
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

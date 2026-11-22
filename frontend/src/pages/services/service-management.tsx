import { useMemo, useRef, useState, type FormEvent } from 'react';
import type {
  Category,
  CategoryListItem,
} from '@/schemas/service-category.schemas';
import type {
  AdminServiceDetail,
  AdminServiceListItem,
} from '@/schemas/service.schemas';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useCategoryStatusMutation,
  useSaveCategoryMutation,
  useSaveServiceMutation,
  useServiceStatusMutation,
} from './api/services.queries';
import {
  CategoryIcon,
  CategoryIconButton,
  toLucideIconName,
  toMobileTypeIcon,
} from './category-icon';

type ServiceData = AdminServiceDetail | AdminServiceListItem;
type CategoryData = Category | CategoryListItem;

type Editor =
  | { kind: 'service'; item?: ServiceData }
  | { kind: 'category'; item?: CategoryData };

export type ServiceAction =
  | Editor
  | { kind: 'status'; item: ServiceData | CategoryData; category: boolean };

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

export function ServiceEditor({
  action,
  categories,
  onClose,
}: {
  action: Editor;
  categories: CategoryListItem[];
  onClose: () => void;
}) {
  const categoryMode = action.kind === 'category';
  const item = action.item;

  // Initial field states
  const initialName = item
    ? 'service_name' in item
      ? item.service_name
      : item.category_name
    : '';
  const initialDescription =
    item && 'description' in item ? (item.description ?? '') : '';
  const initialPrice =
    item && 'base_price' in item ? String(item.base_price) : '';
  const initialCategoryId =
    item && 'category' in item && item.category
      ? String(item.category.category_id)
      : item && 'category_id' in item
        ? String(item.category_id)
        : '';
  const initialIcon =
    action.kind === 'category'
      ? toLucideIconName(action.item?.icon) ||
        toLucideIconName(action.item?.type_icon) ||
        ''
      : '';
  const initialColor =
    action.kind === 'category' ? (action.item?.color_icon ?? null) : null;
  const initialActive = item?.is_active ?? true;
  const initialWarrantyDays =
    item && 'warranty_days' in item && item.warranty_days != null
      ? String(item.warranty_days)
      : '';

  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [price, setPrice] = useState(initialPrice);
  const [warrantyDays, setWarrantyDays] = useState(initialWarrantyDays);
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [selectedIcon, setSelectedIcon] = useState(initialIcon);
  const [iconColor, setIconColor] = useState<string | null>(initialColor);
  const [active, setActive] = useState(initialActive);

  // Images state (for service creation or update)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState('');

  const saveServiceMutation = useSaveServiceMutation();
  const saveCategoryMutation = useSaveCategoryMutation();

  const isPending =
    saveServiceMutation.isPending || saveCategoryMutation.isPending;

  // Existing image count (if editing an existing service with images)
  const existingImagesCount =
    item && 'images' in item && Array.isArray(item.images)
      ? item.images.length
      : 0;
  const maxAddableImages = Math.max(
    0,
    Math.min(5, 10 - existingImagesCount - newFiles.length),
  );

  const filePreviews = useMemo(() => {
    return newFiles.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
  }, [newFiles]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const list = e.target.files;
    if (!list || list.length === 0) return;

    const files = Array.from(list);
    e.target.value = '';

    if (existingImagesCount + newFiles.length >= 10) {
      toast.error('Mỗi dịch vụ tối đa 10 ảnh');
      return;
    }

    if (files.length > maxAddableImages) {
      toast.error(
        `Chỉ được chọn thêm tối đa ${maxAddableImages} ảnh (tối đa 5 ảnh/lần, tổng tối đa 10 ảnh)`,
      );
      return;
    }

    for (const f of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(f.type)) {
        toast.error(`File "${f.name}" không hợp lệ. Chỉ nhận JPEG, PNG, WebP`);
        return;
      }
      if (f.size > MAX_IMAGE_SIZE) {
        toast.error(`File "${f.name}" vượt quá dung lượng 5 MB`);
        return;
      }
    }

    setNewFiles((prev) => [...prev, ...files]);
  }

  function removeSelectedFile(index: number) {
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setGeneralError('');

    if (categoryMode) {
      const categoryIdParam =
        item && 'category_id' in item ? item.category_id : undefined;

      const lucideIcon = toLucideIconName(selectedIcon) || null;
      const typeIcon = toMobileTypeIcon(selectedIcon) || lucideIcon;

      saveCategoryMutation.mutate(
        {
          id: categoryIdParam,
          values: {
            category_name: name.trim(),
            description: description.trim() || null,
            type_icon: typeIcon,
            icon: lucideIcon,
            color_icon: iconColor || null,
            is_active: active,
          },
        },
        {
          onSuccess: () => {
            toast.success(
              categoryIdParam
                ? 'Đã cập nhật loại dịch vụ thành công.'
                : 'Đã thêm loại dịch vụ mới thành công.',
            );
            onClose();
          },
          onError: (err) => {
            const parsed = parseApiError(err);
            if (parsed.code === 'CATEGORY_NAME_CONFLICT') {
              setFieldErrors({ category_name: 'Tên loại dịch vụ đã tồn tại' });
            } else if (
              parsed.code === 'VALIDATION_ERROR' &&
              Array.isArray(parsed.errors)
            ) {
              const errors: Record<string, string> = {};
              parsed.errors.forEach((e: any) => {
                if (e.field) errors[e.field] = e.message;
              });
              setFieldErrors(errors);
            } else {
              setGeneralError(parsed.message);
            }
          },
        },
      );
    } else {
      const serviceIdParam =
        item && 'service_id' in item ? item.service_id : undefined;

      let parsedWarrantyDays: number | null | undefined = undefined;
      const trimmedWarranty = warrantyDays.trim();
      if (!serviceIdParam) {
        // Tạo mới: để trống thì KHÔNG gửi key warranty_days; có số thì gửi number
        if (trimmedWarranty !== '') {
          const num = Number(trimmedWarranty);
          if (!Number.isInteger(num) || num < 1 || num > 3650) {
            setFieldErrors({ warranty_days: 'Số ngày bảo hành phải từ 1 đến 3650' });
            return;
          }
          parsedWarrantyDays = num;
        }
      } else {
        // Sửa: chỉ gửi warranty_days khi người dùng đổi; xóa trống ô thì gửi null
        if (trimmedWarranty !== initialWarrantyDays) {
          if (trimmedWarranty === '') {
            parsedWarrantyDays = null;
          } else {
            const num = Number(trimmedWarranty);
            if (!Number.isInteger(num) || num < 1 || num > 3650) {
              setFieldErrors({ warranty_days: 'Số ngày bảo hành phải từ 1 đến 3650' });
              return;
            }
            parsedWarrantyDays = num;
          }
        }
      }

      // Partial values when editing, full values when creating
      const values: Record<string, unknown> = {
        category_id: categoryId,
        service_name: name.trim(),
        description: description.trim() || null,
        base_price: price.trim(),
        is_active: active,
      };
      if (parsedWarrantyDays !== undefined) {
        values.warranty_days = parsedWarrantyDays;
      }

      saveServiceMutation.mutate(
        {
          id: serviceIdParam,
          values: values as any,
          files: newFiles,
        },
        {
          onSuccess: () => {
            toast.success(
              serviceIdParam
                ? 'Đã cập nhật dịch vụ thành công.'
                : 'Đã tạo dịch vụ mới thành công.',
            );
            onClose();
          },
          onError: (err) => {
            const parsed = parseApiError(err);
            if (parsed.code === 'SERVICE_NAME_CONFLICT') {
              setFieldErrors({
                service_name: 'Tên dịch vụ đã có trong danh mục này',
              });
            } else if (parsed.code === 'CATEGORY_INACTIVE') {
              setFieldErrors({
                category_id: 'Loại dịch vụ này đang ngừng cung cấp',
              });
            } else if (parsed.code === 'IMAGE_LIMIT') {
              setGeneralError('Mỗi dịch vụ tối đa 10 ảnh');
            } else if (
              parsed.code === 'VALIDATION_ERROR' &&
              Array.isArray(parsed.errors)
            ) {
              const errors: Record<string, string> = {};
              parsed.errors.forEach((e: any) => {
                if (e.field) errors[e.field] = e.message;
              });
              setFieldErrors(errors);
            } else {
              setGeneralError(parsed.message);
            }
          },
        },
      );
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-lg"
        showCloseButton={!isPending}
      >
        <DialogHeader>
          <DialogTitle>
            {item ? 'Sửa' : 'Thêm'} {categoryMode ? 'loại dịch vụ' : 'dịch vụ'}
          </DialogTitle>
          <DialogDescription>
            Điền thông tin bên dưới và bấm Lưu để cập nhật.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset disabled={isPending} className="space-y-4">
            {/* Tên dịch vụ / Tên loại dịch vụ */}
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">
                {categoryMode ? 'Tên loại dịch vụ' : 'Tên dịch vụ'} *
              </span>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  categoryMode ? 'Nhập tên loại dịch vụ…' : 'Nhập tên dịch vụ…'
                }
              />
              {fieldErrors.category_name && (
                <p className="text-xs text-destructive">
                  {fieldErrors.category_name}
                </p>
              )}
              {fieldErrors.service_name && (
                <p className="text-xs text-destructive">
                  {fieldErrors.service_name}
                </p>
              )}
            </label>

            {/* Cấu hình Category */}
            {categoryMode && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <span className="block text-sm font-medium">
                    Icon loại dịch vụ
                  </span>
                  <CategoryIconButton
                    value={selectedIcon}
                    onChange={setSelectedIcon}
                    color={iconColor}
                    disabled={isPending}
                  />
                  {fieldErrors.icon && (
                    <p className="text-xs text-destructive">
                      {fieldErrors.icon}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="category-icon-color"
                    className="block text-sm font-medium"
                  >
                    Màu icon
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="category-icon-color"
                      type="color"
                      value={
                        iconColor && /^#[0-9a-f]{6}$/i.test(iconColor)
                          ? iconColor
                          : '#2563eb'
                      }
                      onChange={(event) => setIconColor(event.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border border-input bg-background p-1"
                    />
                    {[
                      '#2563eb',
                      '#16a34a',
                      '#0891b2',
                      '#7c3aed',
                      '#db2777',
                      '#ea580c',
                      '#dc2626',
                      '#475569',
                    ].map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Chọn màu ${color}`}
                        aria-pressed={iconColor?.toLowerCase() === color}
                        onClick={() => setIconColor(color)}
                        className={`size-7 rounded-full border-2 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                          iconColor?.toLowerCase() === color
                            ? 'border-foreground'
                            : 'border-transparent'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="font-mono">
                      {iconColor || 'Màu mặc định'}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={isPending || iconColor === null}
                      onClick={() => setIconColor(null)}
                    >
                      Dùng màu mặc định
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-lg border bg-muted/20 p-3">
                  <CategoryIcon name={selectedIcon} color={iconColor} />
                  <span className="text-sm font-medium">
                    {name.trim() || 'Xem trước loại dịch vụ'}
                  </span>
                </div>
              </div>
            )}

            {/* Cấu hình Service */}
            {!categoryMode && (
              <>
                <div className="space-y-1.5 text-sm">
                  <span className="font-medium">Loại dịch vụ *</span>
                  <Select
                    value={categoryId}
                    onValueChange={(val) => setCategoryId(val)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Chọn loại dịch vụ" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem
                          key={c.category_id}
                          value={String(c.category_id)}
                          disabled={
                            !c.is_active && String(c.category_id) !== categoryId
                          }
                        >
                          {c.category_name}
                          {!c.is_active ? ' (Đã ngừng cung cấp)' : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldErrors.category_id && (
                    <p className="text-xs text-destructive">
                      {fieldErrors.category_id}
                    </p>
                  )}
                </div>

                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium">Giá cơ bản (VND) *</span>
                  <Input
                    required
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Ví dụ: 300000"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                  {fieldErrors.base_price && (
                    <p className="text-xs text-destructive">
                      {fieldErrors.base_price}
                    </p>
                  )}
                </label>

                {/* Thời gian bảo hành */}
                <div className="space-y-1.5 text-sm">
                  <label htmlFor="service-warranty-days" className="font-medium">
                    Thời gian bảo hành (ngày)
                  </label>
                  <Input
                    id="service-warranty-days"
                    type="number"
                    min="1"
                    max="3650"
                    step="1"
                    placeholder="Ví dụ: 30, 60, 90..."
                    value={warrantyDays}
                    onChange={(e) => setWarrantyDays(e.target.value)}
                    className={fieldErrors.warranty_days ? 'border-destructive' : ''}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Để trống nếu dịch vụ không có bảo hành (ví dụ: vệ sinh, bơm ga)
                  </p>
                  {fieldErrors.warranty_days && (
                    <p className="text-xs text-destructive">
                      {fieldErrors.warranty_days}
                    </p>
                  )}
                </div>

                {/* Chọn ảnh tải kèm */}
                <div className="space-y-2 border-t pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">
                      Hình ảnh đính kèm ({existingImagesCount + newFiles.length}
                      /10)
                    </span>
                    {maxAddableImages > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isPending}
                      >
                        <ImagePlus className="size-4" />
                        Chọn ảnh
                      </Button>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={handleFileChange}
                  />

                  {newFiles.length > 0 && (
                    <div className="grid grid-cols-4 gap-2 pt-2">
                      {filePreviews.map((p, idx) => (
                        <div
                          key={idx}
                          className="relative aspect-square overflow-hidden rounded-md border bg-muted"
                        >
                          <img
                            src={p.url}
                            alt="Xem trước"
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeSelectedFile(idx)}
                            className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                            title="Bỏ chọn"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Định dạng: JPEG, PNG, WebP. Tối đa 5 MB/ảnh. Tối đa 5 ảnh
                    mỗi lần lưu.
                  </p>
                </div>
              </>
            )}

            {/* Mô tả */}
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Mô tả</span>
              <textarea
                className="min-h-24 w-full rounded-md border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={description}
                placeholder="Nhập mô tả chi tiết…"
                onChange={(e) => setDescription(e.target.value)}
              />
              {fieldErrors.description && (
                <p className="text-xs text-destructive">
                  {fieldErrors.description}
                </p>
              )}
            </label>

            {/* Trạng thái hoạt động */}
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="size-4 rounded border-input"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              Đang cung cấp
            </label>
          </fieldset>

          {generalError && (
            <p role="alert" className="text-sm text-destructive">
              {generalError}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isPending} className="gap-1.5">
              {isPending && <Loader2 className="size-4 animate-spin" />}
              Xác nhận & Lưu
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function StatusDialog({
  action,
  onClose,
}: {
  action: Extract<ServiceAction, { kind: 'status' }>;
  onClose: () => void;
}) {
  const item = action.item;
  const active = !item.is_active;

  const serviceStatusMutation = useServiceStatusMutation();
  const categoryStatusMutation = useCategoryStatusMutation();

  const isPending =
    serviceStatusMutation.isPending || categoryStatusMutation.isPending;
  const error = serviceStatusMutation.error || categoryStatusMutation.error;

  function handleConfirm() {
    if (action.category) {
      const id = (item as CategoryData).category_id;
      categoryStatusMutation.mutate(
        { id, is_active: active },
        {
          onSuccess: () => {
            toast.success('Đã cập nhật trạng thái loại dịch vụ.');
            onClose();
          },
          onError: (err) => {
            toast.error(parseApiError(err).message);
          },
        },
      );
    } else {
      const id = (item as ServiceData).service_id;
      serviceStatusMutation.mutate(
        { id, is_active: active },
        {
          onSuccess: () => {
            toast.success('Đã cập nhật trạng thái dịch vụ.');
            onClose();
          },
          onError: (err) => {
            toast.error(parseApiError(err).message);
          },
        },
      );
    }
  }

  const name = 'service_name' in item ? item.service_name : item.category_name;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>
            {active ? 'Cung cấp trở lại' : 'Ngừng cung cấp'}
          </DialogTitle>
          <DialogDescription>
            {active ? 'Bật lại' : 'Ngừng cung cấp'} “{name}”?
            {action.category && !active
              ? ' Các dịch vụ thuộc nhóm này sẽ bị ẩn khỏi danh mục công khai.'
              : ''}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p role="alert" className="mb-4 text-sm text-destructive">
            {parseApiError(error).message}
          </p>
        )}

        <DialogFooter className="flex gap-2">
          <Button variant="outline" disabled={isPending} onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant={active ? 'primary' : 'destructive'}
            disabled={isPending}
            onClick={handleConfirm}
            className="gap-1.5"
          >
            {isPending && <Loader2 className="size-4 animate-spin" />}
            {active ? 'Xác nhận' : 'Xác nhận'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

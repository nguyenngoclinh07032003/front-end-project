import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type {
  Category,
  CategoryListItem,
} from '@/schemas/service-category.schemas';
import type {
  AdminServiceDetail,
  AdminServiceListItem,
} from '@/schemas/service.schemas';
import {
  AlertCircle,
  Banknote,
  FolderTree,
  ImagePlus,
  Loader2,
  Palette,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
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
const WARRANTY_PRESETS = [
  { label: 'Không BH', value: '' },
  { label: '30 ngày', value: '30' },
  { label: '90 ngày', value: '90' },
  { label: '180 ngày', value: '180' },
  { label: '365 ngày', value: '365' },
] as const;

const vndFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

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

  useEffect(() => {
    return () => {
      filePreviews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [filePreviews]);

  const numericPrice = Number(price);
  const formattedPricePreview =
    price.trim() !== '' && !Number.isNaN(numericPrice) && numericPrice >= 0
      ? vndFormatter.format(numericPrice)
      : null;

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
      if (!name.trim()) {
        setFieldErrors({ category_name: 'Vui lòng nhập tên loại dịch vụ' });
        return;
      }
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

      const clientErrors: Record<string, string> = {};
      if (!name.trim()) {
        clientErrors.service_name = 'Vui lòng nhập tên dịch vụ';
      }
      if (!categoryId) {
        clientErrors.category_id = 'Vui lòng chọn loại dịch vụ';
      }
      if (price.trim() === '' || Number.isNaN(Number(price)) || Number(price) < 0) {
        clientErrors.base_price = 'Giá cơ bản phải là số lớn hơn hoặc bằng 0';
      }
      if (Object.keys(clientErrors).length > 0) {
        setFieldErrors(clientErrors);
        return;
      }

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
        className="max-h-[90vh] flex flex-col p-0 overflow-hidden sm:max-w-xl"
        showCloseButton={!isPending}
      >
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/70 shrink-0">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {categoryMode ? (
                <FolderTree className="size-5" />
              ) : (
                <Wrench className="size-5" />
              )}
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-semibold text-foreground">
                {item ? 'Chỉnh sửa' : 'Thêm'}{' '}
                {categoryMode ? 'loại dịch vụ' : 'dịch vụ mới'}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
                {categoryMode
                  ? 'Thiết lập tên, biểu tượng, màu sắc và trạng thái cho nhóm dịch vụ.'
                  : 'Cấu hình thông tin dịch vụ, đơn giá cơ bản, chính sách bảo hành và hình ảnh minh họa.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col min-h-0 flex-1">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {generalError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{generalError}</span>
              </div>
            )}

            <fieldset disabled={isPending} className="space-y-4">
              {/* Section 1: Thông tin cơ bản */}
              <div className="space-y-3.5 rounded-xl border border-border/70 bg-muted/20 p-4">
                <div className="flex items-center gap-2 border-b border-border/60 pb-2">
                  {categoryMode ? (
                    <FolderTree className="size-3.5 text-primary" />
                  ) : (
                    <Wrench className="size-3.5 text-primary" />
                  )}
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                    1. Thông tin cơ bản
                  </h3>
                </div>

                {/* Tên dịch vụ / Tên loại dịch vụ */}
                <div className="space-y-1.5">
                  <Label htmlFor="service-editor-name" className="text-xs font-medium">
                    {categoryMode ? 'Tên loại dịch vụ' : 'Tên dịch vụ'}{' '}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="service-editor-name"
                    autoFocus
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.category_name || fieldErrors.service_name) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          category_name: '',
                          service_name: '',
                        }));
                      }
                    }}
                    placeholder={
                      categoryMode
                        ? 'VD: Điều hòa, Bình nóng lạnh, Máy giặt...'
                        : 'VD: Vệ sinh điều hòa treo tường 1-2HP...'
                    }
                    className={`h-9 bg-background text-xs ${
                      fieldErrors.category_name || fieldErrors.service_name
                        ? 'border-destructive focus-visible:ring-destructive/30'
                        : ''
                    }`}
                  />
                  {fieldErrors.category_name && (
                    <p className="text-[11px] text-destructive">
                      {fieldErrors.category_name}
                    </p>
                  )}
                  {fieldErrors.service_name && (
                    <p className="text-[11px] text-destructive">
                      {fieldErrors.service_name}
                    </p>
                  )}
                </div>

                {/* Loại dịch vụ (chỉ cho chế độ Service) */}
                {!categoryMode && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">
                      Loại dịch vụ <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={categoryId}
                      onValueChange={(val) => {
                        setCategoryId(val);
                        if (fieldErrors.category_id) {
                          setFieldErrors((prev) => ({ ...prev, category_id: '' }));
                        }
                      }}
                    >
                      <SelectTrigger
                        className={`h-9 w-full bg-background text-xs ${
                          fieldErrors.category_id ? 'border-destructive' : ''
                        }`}
                      >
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
                            className="text-xs"
                          >
                            {c.category_name}
                            {!c.is_active ? ' (Đã ngừng cung cấp)' : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldErrors.category_id && (
                      <p className="text-[11px] text-destructive">
                        {fieldErrors.category_id}
                      </p>
                    )}
                  </div>
                )}

                {/* Mô tả */}
                <div className="space-y-1.5">
                  <Label htmlFor="service-editor-desc" className="text-xs font-medium">
                    Mô tả chi tiết{' '}
                    <span className="font-normal text-muted-foreground">(Tùy chọn)</span>
                  </Label>
                  <Textarea
                    id="service-editor-desc"
                    rows={3}
                    className="bg-background text-xs resize-none"
                    value={description}
                    placeholder="Nhập phạm vi công việc, quy trình hoặc lưu ý áp dụng..."
                    onChange={(e) => setDescription(e.target.value)}
                  />
                  {fieldErrors.description && (
                    <p className="text-[11px] text-destructive">
                      {fieldErrors.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Cấu hình Category */}
              {categoryMode && (
                <div className="space-y-3.5 rounded-xl border border-border/70 bg-muted/20 p-4">
                  <div className="flex items-center gap-2 border-b border-border/60 pb-2">
                    <Palette className="size-3.5 text-primary" />
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                      2. Biểu tượng &amp; Màu sắc hiển thị
                    </h3>
                  </div>

                  {/* Live Preview Card */}
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background p-3.5 shadow-2xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryIcon
                        name={selectedIcon}
                        color={iconColor}
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl"
                        iconClassName="size-5"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {name.trim() || 'Xem trước loại dịch vụ'}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {description.trim() || 'Mô tả ngắn sẽ hiển thị tại đây'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        active
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {active ? 'Đang cung cấp' : 'Tạm ngừng'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">
                        Biểu tượng hiển thị
                      </Label>
                      <CategoryIconButton
                        value={selectedIcon}
                        onChange={setSelectedIcon}
                        color={iconColor}
                        disabled={isPending}
                      />
                      {fieldErrors.icon && (
                        <p className="text-[11px] text-destructive">
                          {fieldErrors.icon}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="category-icon-color" className="text-xs font-medium">
                          Màu chủ đạo
                        </Label>
                        {iconColor !== null && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setIconColor(null)}
                            className="text-[11px] font-medium text-primary hover:underline cursor-pointer disabled:opacity-50"
                          >
                            Mặc định
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-input bg-background px-2.5 py-2">
                        <input
                          id="category-icon-color"
                          type="color"
                          value={
                            iconColor && /^#[0-9a-f]{6}$/i.test(iconColor)
                              ? iconColor
                              : '#2563eb'
                          }
                          onChange={(event) => setIconColor(event.target.value)}
                          className="h-6 w-7 cursor-pointer rounded border border-input bg-background p-0.5"
                          title="Chọn màu tùy chỉnh"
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
                            className={`size-6 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                              iconColor?.toLowerCase() === color
                                ? 'border-foreground scale-110'
                                : 'border-transparent'
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Section 2 & 3 cho chế độ Service */}
              {!categoryMode && (
                <>
                  {/* Section 2: Giá & Bảo hành */}
                  <div className="space-y-3.5 rounded-xl border border-border/70 bg-muted/20 p-4">
                    <div className="flex items-center gap-2 border-b border-border/60 pb-2">
                      <Banknote className="size-3.5 text-primary" />
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                        2. Đơn giá &amp; Bảo hành
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {/* Giá cơ bản */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor="service-base-price" className="text-xs font-medium">
                            Giá cơ bản (VND) <span className="text-destructive">*</span>
                          </Label>
                          {formattedPricePreview && (
                            <span className="font-mono text-[11px] font-semibold text-primary">
                              {formattedPricePreview}
                            </span>
                          )}
                        </div>
                        <Input
                          id="service-base-price"
                          type="number"
                          inputMode="numeric"
                          min="0"
                          step="1000"
                          placeholder="VD: 300000"
                          value={price}
                          onChange={(e) => {
                            setPrice(e.target.value);
                            if (fieldErrors.base_price) {
                              setFieldErrors((prev) => ({ ...prev, base_price: '' }));
                            }
                          }}
                          className={`h-9 bg-background font-mono text-xs ${
                            fieldErrors.base_price
                              ? 'border-destructive focus-visible:ring-destructive/30'
                              : ''
                          }`}
                        />
                        {fieldErrors.base_price && (
                          <p className="text-[11px] text-destructive">
                            {fieldErrors.base_price}
                          </p>
                        )}
                      </div>

                      {/* Thời gian bảo hành */}
                      <div className="space-y-1.5">
                        <Label
                          htmlFor="service-warranty-days"
                          className="text-xs font-medium flex items-center gap-1"
                        >
                          <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                          Thời gian bảo hành (ngày)
                        </Label>
                        <Input
                          id="service-warranty-days"
                          type="number"
                          inputMode="numeric"
                          min="1"
                          max="3650"
                          step="1"
                          placeholder="Để trống nếu không bảo hành"
                          value={warrantyDays}
                          onChange={(e) => {
                            setWarrantyDays(e.target.value);
                            if (fieldErrors.warranty_days) {
                              setFieldErrors((prev) => ({
                                ...prev,
                                warranty_days: '',
                              }));
                            }
                          }}
                          className={`h-9 bg-background font-mono text-xs ${
                            fieldErrors.warranty_days
                              ? 'border-destructive focus-visible:ring-destructive/30'
                              : ''
                          }`}
                        />
                        {fieldErrors.warranty_days && (
                          <p className="text-[11px] text-destructive">
                            {fieldErrors.warranty_days}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Quick warranty presets */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-muted-foreground me-1">
                        Chọn nhanh bảo hành:
                      </span>
                      {WARRANTY_PRESETS.map((preset) => {
                        const isSelected = warrantyDays.trim() === preset.value;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              setWarrantyDays(preset.value);
                              if (fieldErrors.warranty_days) {
                                setFieldErrors((prev) => ({
                                  ...prev,
                                  warranty_days: '',
                                }));
                              }
                            }}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border bg-background text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 3: Hình ảnh đính kèm */}
                  <div className="space-y-3 rounded-xl border border-border/70 bg-muted/20 p-4">
                    <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                      <div className="flex items-center gap-2">
                        <ImagePlus className="size-3.5 text-primary" />
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                          3. Hình ảnh minh họa ({existingImagesCount + newFiles.length}/10)
                        </h3>
                      </div>
                      {maxAddableImages > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1.5 text-xs bg-background"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isPending}
                        >
                          <ImagePlus className="size-3.5" />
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

                    {newFiles.length > 0 ? (
                      <div className="grid grid-cols-4 gap-2">
                        {filePreviews.map((p, idx) => (
                          <div
                            key={idx}
                            className="relative aspect-square overflow-hidden rounded-lg border bg-background"
                          >
                            <img
                              src={p.url}
                              alt="Xem trước"
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => removeSelectedFile(idx)}
                              className="absolute top-1 right-1 rounded-full bg-black/65 p-1 text-white hover:bg-black/85 cursor-pointer"
                              title="Bỏ chọn"
                            >
                              <X className="size-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isPending || maxAddableImages <= 0}
                        className="flex w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-background/60 py-5 text-center transition-colors hover:border-primary/50 hover:bg-background cursor-pointer disabled:opacity-50"
                      >
                        <ImagePlus className="size-5 text-muted-foreground" />
                        <span className="text-xs font-medium text-foreground">
                          Nhấn để tải ảnh dịch vụ lên
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          JPEG, PNG, WebP · Tối đa 5 MB/ảnh · Tối đa 5 ảnh/lần lưu
                        </span>
                      </button>
                    )}
                  </div>
                </>
              )}

              {/* Trạng thái hoạt động */}
              <label className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 px-4 py-3 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Checkbox
                    checked={active}
                    onCheckedChange={(v) => setActive(Boolean(v))}
                    disabled={isPending}
                  />
                  <div>
                    <div className="text-xs font-semibold text-foreground">
                      Đang cung cấp
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Hiển thị trong danh mục để khách hàng và nhân viên có thể đặt đơn.
                    </div>
                  </div>
                </div>
              </label>
            </fieldset>
          </div>

          <DialogFooter className="flex items-center justify-end gap-2 border-t border-border/70 bg-muted/20 px-6 py-3.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isPending}
              className="gap-1.5 font-medium"
            >
              {isPending && <Loader2 className="size-3.5 animate-spin" />}
              {item ? 'Lưu thay đổi' : 'Xác nhận & Tạo mới'}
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

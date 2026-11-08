import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { queryKeys } from '@/lib/query-keys';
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
import type { ServiceCategory, ServiceItem } from './api/services-response';
import {
  servicesApi,
  type CategoryInput,
  type ServiceInput,
} from './api/services.api';
import { CategoryIcon, CategoryIconButton } from './category-icon';

type Editor =
  | { kind: 'service'; item?: ServiceItem }
  | { kind: 'category'; item?: ServiceCategory };
export type ServiceAction =
  | Editor
  | { kind: 'status'; item: ServiceItem | ServiceCategory; category: boolean };
function errorMessage(error: unknown) {
  const parsed = parseApiError(error);
  const errors: unknown = parsed.errors;
  const fields = Array.isArray(errors)
    ? errors
        .map((e) =>
          e && typeof e === 'object' && 'message' in e ? String(e.message) : '',
        )
        .filter(Boolean)
        .join(' · ')
    : '';
  return fields || parsed.message;
}
export function ServiceEditor({
  action,
  categories,
  onClose,
}: {
  action: Editor;
  categories: ServiceCategory[];
  onClose: () => void;
}) {
  const categoryMode = action.kind === 'category';
  const item = action.item;
  const [name, setName] = useState(
    item
      ? 'service_name' in item
        ? item.service_name
        : item.category_name
      : '',
  );
  const [description, setDescription] = useState(item?.description ?? '');
  const [price, setPrice] = useState(
    item && 'base_price' in item ? item.base_price : '',
  );
  const [category, setCategory] = useState(
    item && 'category_id' in item ? String(item.category_id) : '',
  );
  const [selectedIcon, setSelectedIcon] = useState(
    action.kind === 'category'
      ? action.item?.type_icon || action.item?.icon || ''
      : '',
  );
  const [iconColor, setIconColor] = useState<string | null>(
    action.kind === 'category' ? (action.item?.color_icon ?? null) : null,
  );
  const [active, setActive] = useState(item?.is_active ?? true);
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      if (categoryMode)
        return servicesApi.saveCategory(
          {
            category_name: name.trim(),
            color_icon: iconColor,
            type_icon: selectedIcon || null,
            description: description.trim() || null,
            is_active: active,
          } satisfies CategoryInput,
          item && 'category_id' in item ? item.category_id : undefined,
        );
      return servicesApi.save(
        {
          service_name: name.trim(),
          description: description.trim() || null,
          base_price: price,
          category_id: category,
          is_active: active,
        } satisfies ServiceInput,
        item && 'service_id' in item ? item.service_id : undefined,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.services.all }),
        client.invalidateQueries({ queryKey: queryKeys.serviceCategories.all }),
      ]);
      toast.success('Đã lưu thành công.');
      onClose();
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!save.isPending) save.mutate();
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) onClose();
      }}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-lg"
        showCloseButton={!save.isPending}
      >
        <DialogHeader>
          <DialogTitle>
            {item ? 'Sửa' : 'Thêm'} {categoryMode ? 'loại dịch vụ' : 'dịch vụ'}
          </DialogTitle>
          <DialogDescription>
            Nhập thông tin và lưu lên máy chủ.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={save.isPending} className="space-y-4">
            <label className="block space-y-2 text-sm">
              <span>{categoryMode ? 'Tên loại dịch vụ' : 'Tên dịch vụ'} *</span>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                pattern=".*\S.*"
              />
            </label>
            {categoryMode && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <span className="block text-sm">Icon loại dịch vụ</span>
                  <CategoryIconButton
                    value={selectedIcon}
                    onChange={setSelectedIcon}
                    color={iconColor}
                    disabled={save.isPending}
                  />
                </div>
                <label htmlFor="category-icon-color" className="block text-sm">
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
                      className={`size-7 rounded-full border-2 focus-visible:outline-2 focus-visible:outline-offset-2 ${iconColor?.toLowerCase() === color ? 'border-foreground' : 'border-transparent'}`}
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
                    disabled={save.isPending || iconColor === null}
                    onClick={() => setIconColor(null)}
                  >
                    Dùng màu mặc định
                  </Button>
                </div>
                <div className="flex items-center gap-3 rounded-lg border bg-muted/20 p-3">
                  <CategoryIcon name={selectedIcon} color={iconColor} />
                  <span className="text-sm font-medium">
                    {name.trim() || 'Xem trước loại dịch vụ'}
                  </span>
                </div>
              </div>
            )}
            {!categoryMode && (
              <>
                <label className="block space-y-2 text-sm">
                  <span>Loại dịch vụ *</span>
                  <select
                    required
                    className="h-10 w-full rounded-md border border-input bg-background px-3"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="">Chọn loại dịch vụ</option>
                    {categories.map((c) => (
                      <option
                        key={c.category_id}
                        value={String(c.category_id)}
                        disabled={
                          !c.is_active && String(c.category_id) !== category
                        }
                      >
                        {c.category_name}
                        {c.is_active ? '' : ' (Đã ngừng)'}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-2 text-sm">
                  <span>Giá cơ bản (VND) *</span>
                  <Input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </label>
              </>
            )}
            <label className="block space-y-2 text-sm">
              <span>Mô tả</span>
              <textarea
                className="min-h-24 w-full rounded-md border border-input bg-background p-3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              Đang cung cấp
            </label>
          </fieldset>
          {save.error && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(save.error)}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={save.isPending}
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Đang lưu…' : 'Lưu'}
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
  const client = useQueryClient();
  const item = action.item;
  const active = !item.is_active;
  const mutation = useMutation({
    mutationFn: () =>
      action.category
        ? servicesApi.categoryStatus(
            (item as ServiceCategory).category_id,
            active,
          )
        : servicesApi.status((item as ServiceItem).service_id, active),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.services.all }),
        client.invalidateQueries({ queryKey: queryKeys.serviceCategories.all }),
      ]);
      toast.success('Đã cập nhật trạng thái.');
      onClose();
    },
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!mutation.isPending}>
        <DialogHeader>
          <DialogTitle>
            {active ? 'Cung cấp trở lại' : 'Ngừng cung cấp'}
          </DialogTitle>
          <DialogDescription>
            {active ? 'Bật lại' : 'Ngừng cung cấp'} “
            {'service_name' in item ? item.service_name : item.category_name}”?
            {action.category && !active
              ? ' Các dịch vụ thuộc nhóm này sẽ bị ẩn khỏi danh mục công khai.'
              : ''}
          </DialogDescription>
        </DialogHeader>
        {mutation.error && (
          <p role="alert" className="mb-4 text-sm text-destructive">
            {errorMessage(mutation.error)}
          </p>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={onClose}
          >
            Hủy
          </Button>
          <Button
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? 'Đang cập nhật…' : 'Xác nhận'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

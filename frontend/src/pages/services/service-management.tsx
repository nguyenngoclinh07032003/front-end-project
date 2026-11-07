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
import { useServiceCategories } from './api/services.queries';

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
  const [active, setActive] = useState(item?.is_active ?? true);
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      if (categoryMode)
        return servicesApi.saveCategory(
          {
            category_name: name.trim(),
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
      <DialogContent className="sm:max-w-lg" showCloseButton={!save.isPending}>
        <DialogHeader>
          <DialogTitle>
            {item ? 'Sửa' : 'Thêm'} {categoryMode ? 'nhóm dịch vụ' : 'dịch vụ'}
          </DialogTitle>
          <DialogDescription>
            Nhập thông tin và lưu lên máy chủ.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={save.isPending} className="space-y-4">
            <label className="block space-y-2 text-sm">
              <span>{categoryMode ? 'Tên nhóm dịch vụ' : 'Tên dịch vụ'} *</span>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                pattern=".*\S.*"
              />
            </label>
            {!categoryMode && (
              <>
                <label className="block space-y-2 text-sm">
                  <span>Nhóm dịch vụ *</span>
                  <select
                    required
                    className="h-10 w-full rounded-md border border-input bg-background px-3"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="">Chọn nhóm dịch vụ</option>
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
export function CategoryManager({ onClose }: { onClose: () => void }) {
  const categories = useServiceCategories(true);
  const [action, setAction] = useState<ServiceAction>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  async function edit(item: ServiceCategory) {
    setError('');
    setLoading(true);
    try {
      setAction({
        kind: 'category',
        item: await servicesApi.categoryDetail(item.category_id),
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open && !action && !loading) onClose();
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Quản lý nhóm dịch vụ</DialogTitle>
            <DialogDescription>
              Thêm, sửa và bật/tắt nhóm dịch vụ.
            </DialogDescription>
          </DialogHeader>
          <div className="mb-4 flex flex-wrap gap-2">
            <Input
              aria-label="Tìm nhóm dịch vụ"
              placeholder="Tìm nhóm dịch vụ…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1"
            />
            <Button
              disabled={loading}
              onClick={() => setAction({ kind: 'category' })}
            >
              Thêm nhóm dịch vụ
            </Button>
            <Button
              variant="outline"
              disabled={categories.isFetching}
              onClick={() => void categories.refetch()}
            >
              Làm mới
            </Button>
          </div>
          {(categories.error || error) && (
            <p role="alert" className="mb-3 text-sm text-destructive">
              {error || errorMessage(categories.error)}
            </p>
          )}
          <div className="max-h-[55vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="p-3">Nhóm dịch vụ</th>
                  <th className="p-3">Trạng thái</th>
                  <th className="p-3">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {categories.isPending ? (
                  <tr>
                    <td colSpan={3} className="p-4 text-center">
                      Đang tải…
                    </td>
                  </tr>
                ) : (
                  categories.data
                    ?.filter((c) =>
                      c.category_name
                        .toLocaleLowerCase('vi')
                        .includes(search.toLocaleLowerCase('vi')),
                    )
                    .map((c) => (
                      <tr className="border-b" key={c.category_id}>
                        <td className="p-3">{c.category_name}</td>
                        <td className="p-3">
                          {c.is_active ? 'Đang cung cấp' : 'Đã ngừng'}
                        </td>
                        <td className="p-3">
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={loading}
                              onClick={() => void edit(c)}
                            >
                              Sửa
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={loading}
                              onClick={() =>
                                setAction({
                                  kind: 'status',
                                  item: c,
                                  category: true,
                                })
                              }
                            >
                              {c.is_active ? 'Ngừng cung cấp' : 'Bật lại'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
            {!categories.isPending &&
              !categories.error &&
              categories.data?.length === 0 && (
                <p className="p-4 text-center">Chưa có nhóm dịch vụ.</p>
              )}
          </div>
        </DialogContent>
      </Dialog>
      {action?.kind === 'category' && (
        <ServiceEditor
          action={action}
          categories={categories.data ?? []}
          onClose={() => setAction(undefined)}
        />
      )}{' '}
      {action?.kind === 'status' && (
        <StatusDialog action={action} onClose={() => setAction(undefined)} />
      )}
    </>
  );
}

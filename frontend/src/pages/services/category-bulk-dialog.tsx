import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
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
import { updateCategoryStatuses } from './api/category-bulk';
import type { ServiceCategory } from './api/services-response';
import { servicesApi } from './api/services.api';

export function CategoryBulkDialog({
  items,
  active,
  onClose,
  onComplete,
}: {
  items: ServiceCategory[];
  active: boolean;
  onClose: () => void;
  onComplete: (ids: string[]) => void;
}) {
  const client = useQueryClient();
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof updateCategoryStatuses>>>();
  async function run() {
    setPending(true);
    try {
      const outcome = await updateCategoryStatuses(
        items,
        active,
        servicesApi.categoryStatus,
        setProgress,
      );
      setResult(outcome);
      onComplete(outcome.succeeded);
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.services.all }),
        client.invalidateQueries({ queryKey: queryKeys.serviceCategories.all }),
      ]);
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-lg"
        showCloseButton={!pending}
      >
        <DialogHeader>
          <DialogTitle>
            {active ? 'Bật cung cấp' : 'Ngừng cung cấp'} hàng loạt
          </DialogTitle>
          <DialogDescription>
            Xác nhận {active ? 'bật' : 'ngừng cung cấp'} {items.length} loại
            dịch vụ đã chọn. Khi ngừng cung cấp, các dịch vụ thuộc loại này sẽ
            bị ẩn khỏi danh mục công khai.
          </DialogDescription>
        </DialogHeader>
        {pending && (
          <p role="status" className="text-sm">
            Đang xử lý {progress}/{items.length}…
          </p>
        )}
        {result && (
          <div role="status" className="space-y-3 text-sm">
            <p>
              Thành công: {result.succeeded.length}. Thất bại:{' '}
              {result.failed.length}.
            </p>
            {result.failed.length > 0 && (
              <ul className="max-h-60 list-disc space-y-2 overflow-auto ps-5 text-destructive">
                {result.failed.map(({ item, error }) => (
                  <li key={item.category_id}>
                    {item.category_name}: {parseApiError(error).message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <DialogFooter className="mt-5 flex gap-2">
          <Button variant="outline" disabled={pending} onClick={onClose}>
            {result ? 'Đóng' : 'Hủy'}
          </Button>
          {!result && (
            <Button
              disabled={pending}
              variant={active ? 'primary' : 'destructive'}
              className="gap-1.5"
              onClick={() => void run()}
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {active ? 'Xác nhận' : 'Xác nhận'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

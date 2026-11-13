import { AdminMenuItem } from '../types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface Props {
  item: AdminMenuItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmDelete: (item: AdminMenuItem) => Promise<void>;
  onSwitchToDeactivate: (item: AdminMenuItem) => Promise<void>;
}

export function MenuDeleteDialog({ item, open, onOpenChange, onConfirmDelete, onSwitchToDeactivate }: Props) {
  if (!item) return null;

  const handleConfirm = async () => {
    await onConfirmDelete(item);
    onOpenChange(false);
  };

  const handleDeactivate = async () => {
    await onSwitchToDeactivate(item);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Xóa mục menu</DialogTitle>
          <DialogDescription>
            Bạn có chắc chắn muốn xóa mục "{item.title || item.key}"? Thao tác này không thể hoàn tác.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-2 text-xs">
          <p>Nếu bạn chỉ muốn ẩn tạm thời mục này, hãy chọn <b>Chỉ ẩn khỏi menu</b> thay vì xóa vĩnh viễn.</p>
        </div>
        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button>
          <Button variant="secondary" onClick={handleDeactivate}>Chỉ ẩn khỏi menu</Button>
          <Button variant="destructive" onClick={handleConfirm}>Xóa vĩnh viễn</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

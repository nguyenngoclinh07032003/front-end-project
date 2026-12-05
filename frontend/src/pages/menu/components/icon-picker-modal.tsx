import { useMemo, useState } from 'react';
import { UniversalIcon } from '@/layouts/demo1/components/universal-icon';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { menuIconNames, normalizeMenuIcon } from '../menu-icons';

interface IconPickerModalProps {
  value: string;
  onChange: (value: string) => void;
  trigger?: React.ReactNode;
}

export function IconPickerModal({
  value,
  onChange,
  trigger,
}: IconPickerModalProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const iconsToDisplay = useMemo(() => {
    const s = search.toLowerCase().trim();
    return menuIconNames
      .filter(
        (name) =>
          name.includes(s) ||
          name.replace(/-/g, '').includes(s.replace(/-/g, '')),
      )
      .slice(0, 200);
  }, [search]);

  const handleSelect = (icon: string) => {
    onChange(icon);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button type="button" variant="outline" className="px-3 shrink-0">
            Chọn biểu tượng
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-3xl flex flex-col max-h-[85vh]">
        <DialogHeader>
          <DialogTitle>Chọn biểu tượng</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Chọn biểu tượng Lucide cho mục menu.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 overflow-hidden grow">
          <Input
            placeholder="Tìm biểu tượng... (VD: home, user, wrench)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10"
          />

          <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-2 overflow-y-auto p-1 pb-4 min-h-[300px] content-start">
            {iconsToDisplay.length > 0 ? (
              iconsToDisplay.map((ico: string) => (
                <button
                  key={ico}
                  type="button"
                  className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-md border hover:bg-muted transition-colors ${
                    normalizeMenuIcon(value) === ico
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-muted-foreground'
                  }`}
                  onClick={() => handleSelect(ico)}
                  title={ico}
                >
                  <UniversalIcon icon={ico} className="size-6 text-2xl" />
                </button>
              ))
            ) : (
              <div className="col-span-full text-center text-muted-foreground py-8 text-sm">
                Không tìm thấy biểu tượng phù hợp.
              </div>
            )}
          </div>
          <div className="text-xs text-muted-foreground text-center">
            Hiển thị tối đa 200 kết quả. Nhập từ khóa để tìm nhanh biểu tượng cần dùng.
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

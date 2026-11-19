import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { AlertCircle } from 'lucide-react';

interface ClockNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  warningMessage?: string;
  onSubmit: (note: string) => void;
  isLoading: boolean;
}

export function ClockNoteDialog({
  open,
  onOpenChange,
  title,
  description,
  warningMessage,
  onSubmit,
  isLoading,
}: ClockNoteDialogProps) {
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setNote('');
      setError(null);
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (trimmed.length < 3) {
      setError('Ghi chú giải trình tối thiểu 3 ký tự');
      return;
    }
    if (trimmed.length > 500) {
      setError('Ghi chú giải trình tối đa 500 ký tự');
      return;
    }
    setError(null);
    onSubmit(trimmed);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {warningMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{warningMessage}</span>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="clock-note">
              Ghi chú giải trình <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="clock-note"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Nhập lý do (ví dụ: làm việc tại địa điểm khách hàng, tăng ca phát sinh...)"
              rows={4}
              maxLength={500}
              className="resize-none"
              autoFocus
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              {error ? (
                <span className="text-destructive font-medium">{error}</span>
              ) : (
                <span>Tối thiểu 3 ký tự</span>
              )}
              <span>{note.length}/500</span>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isLoading || note.trim().length < 3}>
              {isLoading ? 'Đang gửi...' : 'Gửi yêu cầu'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

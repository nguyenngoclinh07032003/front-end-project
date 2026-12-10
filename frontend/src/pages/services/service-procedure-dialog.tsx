import { useEffect, useState } from 'react';
import {
  closestCenter,
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ProcedureStep } from '@/schemas/service.schemas';
import { UpdateServiceProcedurePayloadSchema } from '@/schemas/service.schemas';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  GripVertical,
  Info,
  ListChecks,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useUpdateServiceProcedureMutation } from './api/services.queries';

interface EditableStep {
  uid: string;
  title: string;
  items: string[];
  require_photo: boolean;
  is_required: boolean;
}

const MAX_STEPS = 30;
const MAX_ITEMS_PER_STEP = 30;

function makeUid(): string {
  return `step-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toEditableSteps(steps: ProcedureStep[] | undefined): EditableStep[] {
  if (!steps || steps.length === 0) return [];
  return [...steps]
    .sort((a, b) => a.step_no - b.step_no)
    .map((s) => ({
      uid: makeUid(),
      title: s.title || '',
      items: Array.isArray(s.items) ? [...s.items] : [],
      require_photo: Boolean(s.require_photo),
      is_required: s.is_required !== false,
    }));
}

interface SortableStepCardProps {
  step: EditableStep;
  index: number;
  disabled: boolean;
  onChangeTitle: (val: string) => void;
  onTogglePhoto: (val: boolean) => void;
  onToggleRequired: (val: boolean) => void;
  onAddItem: () => void;
  onChangeItem: (itemIdx: number, val: string) => void;
  onRemoveItem: (itemIdx: number) => void;
  onRemoveStep: () => void;
}

function SortableStepCard({
  step,
  index,
  disabled,
  onChangeTitle,
  onTogglePhoto,
  onToggleRequired,
  onAddItem,
  onChangeItem,
  onRemoveItem,
  onRemoveStep,
}: SortableStepCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.uid, disabled });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'rounded-xl border border-border/80 bg-background p-3.5 space-y-3 transition-shadow',
        isDragging && 'opacity-70 shadow-lg ring-2 ring-primary/30 z-10',
      )}
    >
      {/* Top Row: Drag handle + Step Number + Title + Remove */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={disabled}
          className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-grab active:cursor-grabbing shrink-0 touch-none"
          title="Kéo thả để đổi thứ tự bước"
        >
          <GripVertical className="size-4" />
        </button>

        <span className="size-6 rounded-full bg-primary/15 text-primary font-mono text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
          {index + 1}
        </span>

        <Input
          value={step.title}
          onChange={(e) => onChangeTitle(e.target.value)}
          disabled={disabled}
          maxLength={200}
          placeholder={`Tên bước ${index + 1} (VD: Kiểm tra máy, Vệ sinh dàn lạnh...)`}
          className="h-8.5 text-xs font-medium bg-background flex-1"
        />

        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={disabled}
          onClick={onRemoveStep}
          className="size-8 text-muted-foreground hover:text-destructive shrink-0"
          title="Xóa bước này"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>

      {/* Sub-items (items) */}
      <div className="ps-9 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-[11px] font-medium text-muted-foreground">
            Hạng mục thao tác chi tiết ({step.items.length}/{MAX_ITEMS_PER_STEP})
          </Label>
          <button
            type="button"
            disabled={disabled || step.items.length >= MAX_ITEMS_PER_STEP}
            onClick={onAddItem}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline disabled:opacity-40 cursor-pointer"
          >
            <Plus className="size-3" />
            Thêm mục con
          </button>
        </div>

        {step.items.length > 0 && (
          <div className="space-y-1.5">
            {step.items.map((itemText, itemIdx) => (
              <div key={itemIdx} className="flex items-center gap-1.5">
                <span className="text-[11px] text-muted-foreground font-mono w-4 text-right shrink-0">
                  •
                </span>
                <Input
                  value={itemText}
                  onChange={(e) => onChangeItem(itemIdx, e.target.value)}
                  disabled={disabled}
                  maxLength={200}
                  placeholder={`Mục con ${itemIdx + 1} (VD: Hỏi tình trạng, Chụp tem máy...)`}
                  className="h-8 text-xs bg-muted/20 flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={disabled}
                  onClick={() => onRemoveItem(itemIdx)}
                  className="size-7 text-muted-foreground hover:text-destructive shrink-0"
                  title="Xóa mục con"
                >
                  <X className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Toggles: require_photo & is_required */}
        <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-border/50">
          <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
            <Switch
              checked={step.require_photo}
              onCheckedChange={onTogglePhoto}
              disabled={disabled}
            />
            <span className="flex items-center gap-1 text-[11px] font-medium">
              <Camera className="size-3 text-sky-500" />
              Bắt buộc chụp ảnh
            </span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
            <Switch
              checked={step.is_required}
              onCheckedChange={onToggleRequired}
              disabled={disabled}
            />
            <span className="flex items-center gap-1 text-[11px] font-medium">
              <CheckCircle2 className="size-3 text-emerald-500" />
              Bắt buộc làm
            </span>
          </label>
        </div>
      </div>
    </div>
  );
}

interface ServiceProcedureDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceId: string | number;
  serviceName: string;
  isServiceActive: boolean;
  initialSteps?: ProcedureStep[];
  isHiddenLoadUnavailable?: boolean;
}

export function ServiceProcedureDialog({
  open,
  onOpenChange,
  serviceId,
  serviceName,
  isServiceActive,
  initialSteps,
  isHiddenLoadUnavailable = false,
}: ServiceProcedureDialogProps) {
  const [steps, setSteps] = useState<EditableStep[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmClearHidden, setConfirmClearHidden] = useState(false);

  const updateMutation = useUpdateServiceProcedureMutation(serviceId);
  const isSaving = updateMutation.isPending;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 },
    }),
  );

  useEffect(() => {
    if (open) {
      setSteps(toEditableSteps(initialSteps));
      setErrorMsg('');
      setConfirmClearHidden(false);
    }
  }, [open, initialSteps]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setSteps((prev) => {
      const oldIndex = prev.findIndex((s) => s.uid === active.id);
      const newIndex = prev.findIndex((s) => s.uid === over.id);
      if (oldIndex === -1 || newIndex === -1) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  };

  const handleAddStep = () => {
    if (steps.length >= MAX_STEPS) {
      toast.error(`Quy trình tối đa ${MAX_STEPS} bước.`);
      return;
    }
    setSteps((prev) => [
      ...prev,
      {
        uid: makeUid(),
        title: '',
        items: [],
        require_photo: false,
        is_required: true,
      },
    ]);
    setConfirmClearHidden(false);
  };

  const handleClearAll = () => {
    setSteps([]);
    setErrorMsg('');
  };

  const handleSave = async () => {
    setErrorMsg('');

    // Chống lỡ tay xóa trắng quy trình của dịch vụ đang ẩn khi GET trả 404
    if (
      !isServiceActive &&
      isHiddenLoadUnavailable &&
      steps.length === 0 &&
      !confirmClearHidden
    ) {
      setConfirmClearHidden(true);
      return;
    }

    const cleanedSteps = steps.map((s) => ({
      title: s.title.trim(),
      items: s.items.map((it) => it.trim()).filter((it) => it.length > 0),
      require_photo: Boolean(s.require_photo),
      is_required: Boolean(s.is_required),
    }));

    const parsed = UpdateServiceProcedurePayloadSchema.safeParse({
      steps: cleanedSteps,
    });
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const stepIdx =
        typeof firstIssue?.path[1] === 'number'
          ? `Bước ${firstIssue.path[1] + 1}: `
          : '';
      setErrorMsg(`${stepIdx}${firstIssue?.message || 'Dữ liệu quy trình chưa hợp lệ.'}`);
      return;
    }

    try {
      await updateMutation.mutateAsync(parsed.data);
      toast.success(
        parsed.data.steps.length === 0
          ? 'Đã xóa quy trình thực hiện của dịch vụ.'
          : `Đã lưu quy trình (${parsed.data.steps.length} bước) thành công.`,
      );
      onOpenChange(false);
    } catch (err) {
      const apiErr = parseApiError(
        err,
        'Không thể lưu quy trình dịch vụ. Vui lòng thử lại.',
      );
      setErrorMsg(apiErr.message);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSaving) onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/70 shrink-0">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ListChecks className="size-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-bold text-foreground">
                Soạn quy trình (Checklist) dịch vụ
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5 truncate">
                Dịch vụ: <strong className="text-foreground">{serviceName}</strong>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs">
          {/* Notice: Only affects new orders */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl border border-border/70 bg-muted/30 text-muted-foreground leading-relaxed">
            <Info className="size-4 text-primary shrink-0 mt-0.5" />
            <span>
              Thay đổi quy trình chỉ áp dụng cho{' '}
              <strong className="text-foreground">các đơn đặt sau khi lưu</strong>.
              Các đơn hàng cũ vẫn giữ nguyên danh sách bước đã chụp tại thời điểm đặt.
            </span>
          </div>

          {/* Notice for hidden services (GET 404) */}
          {!isServiceActive && isHiddenLoadUnavailable && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 leading-relaxed">
              <AlertTriangle className="size-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>
                Dịch vụ này đang ở trạng thái <strong>Ngừng cung cấp (ẩn)</strong> nên
                không thể đọc quy trình hiện có từ API công khai. Bạn có thể soạn mới
                danh sách bước và bấm <strong>Lưu quy trình</strong>.
              </span>
            </div>
          )}

          {confirmClearHidden && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive leading-relaxed">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>
                Bạn đang lưu <strong>0 bước</strong> cho một dịch vụ đang ẩn — thao tác
                này sẽ xóa trắng quy trình hiện có (nếu có). Bấm{' '}
                <strong>Lưu quy trình</strong> thêm lần nữa để xác nhận.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/25 text-destructive">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Toolbar above steps */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">
                Danh sách bước thực hiện
              </span>
              <Badge
                variant="secondary"
                size="xs"
                className="font-mono text-[10px] tabular-nums"
              >
                {steps.length}/{MAX_STEPS} bước
              </Badge>
            </div>

            <div className="flex items-center gap-1.5">
              {steps.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isSaving}
                  onClick={handleClearAll}
                  className="h-8 px-2.5 text-xs text-muted-foreground hover:text-destructive"
                >
                  Xóa hết bước
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving || steps.length >= MAX_STEPS}
                onClick={handleAddStep}
                className="h-8 px-3 text-xs gap-1 bg-background"
              >
                <Plus className="size-3.5" />
                Thêm bước
              </Button>
            </div>
          </div>

          {/* Sortable Steps List */}
          {steps.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/15 p-8 text-center space-y-2.5">
              <ListChecks className="size-8 text-muted-foreground/50 mx-auto" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-foreground">
                  Chưa có bước quy trình nào
                </p>
                <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                  Thêm các bước hướng dẫn để kỹ thuật viên thực hiện và chụp ảnh minh
                  chứng theo đúng chuẩn dịch vụ.
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={isSaving}
                onClick={handleAddStep}
                className="h-8 text-xs gap-1"
              >
                <Plus className="size-3.5" />
                Thêm bước đầu tiên
              </Button>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={steps.map((s) => s.uid)}
                strategy={verticalListSortingStrategy}
                disabled={isSaving}
              >
                <div className="space-y-2.5">
                  {steps.map((step, idx) => (
                    <SortableStepCard
                      key={step.uid}
                      step={step}
                      index={idx}
                      disabled={isSaving}
                      onChangeTitle={(val) =>
                        setSteps((prev) =>
                          prev.map((s) =>
                            s.uid === step.uid ? { ...s, title: val } : s,
                          ),
                        )
                      }
                      onTogglePhoto={(val) =>
                        setSteps((prev) =>
                          prev.map((s) =>
                            s.uid === step.uid
                              ? { ...s, require_photo: val }
                              : s,
                          ),
                        )
                      }
                      onToggleRequired={(val) =>
                        setSteps((prev) =>
                          prev.map((s) =>
                            s.uid === step.uid
                              ? { ...s, is_required: val }
                              : s,
                          ),
                        )
                      }
                      onAddItem={() =>
                        setSteps((prev) =>
                          prev.map((s) =>
                            s.uid === step.uid &&
                            s.items.length < MAX_ITEMS_PER_STEP
                              ? { ...s, items: [...s.items, ''] }
                              : s,
                          ),
                        )
                      }
                      onChangeItem={(itemIdx, val) =>
                        setSteps((prev) =>
                          prev.map((s) =>
                            s.uid === step.uid
                              ? {
                                  ...s,
                                  items: s.items.map((it, i) =>
                                    i === itemIdx ? val : it,
                                  ),
                                }
                              : s,
                          ),
                        )
                      }
                      onRemoveItem={(itemIdx) =>
                        setSteps((prev) =>
                          prev.map((s) =>
                            s.uid === step.uid
                              ? {
                                  ...s,
                                  items: s.items.filter((_, i) => i !== itemIdx),
                                }
                              : s,
                          ),
                        )
                      }
                      onRemoveStep={() =>
                        setSteps((prev) =>
                          prev.filter((s) => s.uid !== step.uid),
                        )
                      }
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </DialogBody>

        <DialogFooter className="px-6 py-3.5 border-t border-border/70 bg-muted/20 shrink-0 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
            className="h-9 text-xs"
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => void handleSave()}
            disabled={isSaving}
            className="h-9 text-xs gap-1.5 font-semibold"
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            {confirmClearHidden ? 'Xác nhận xóa quy trình' : 'Lưu quy trình'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import {
  AlertTriangle,
  Loader2,
  MinusCircle,
  PlusCircle,
  ShieldAlert,
  Users,
  Zap,
} from 'lucide-react';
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
  formatRoleName,
  PERMISSION_METADATA,
  PermissionItem,
  RoleItem,
} from '../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: RoleItem | null;
  addedPermissions: PermissionItem[];
  removedPermissions: PermissionItem[];
  newSelectedCount: number;
  onConfirm: () => void;
  isSubmitting: boolean;
}

export function RolePermissionsConfirmDialog({
  open,
  onOpenChange,
  role,
  addedPermissions,
  removedPermissions,
  newSelectedCount,
  onConfirm,
  isSubmitting,
}: Props) {
  if (!role) return null;

  const totalChanges = addedPermissions.length + removedPermissions.length;
  const isRemovingAll = newSelectedCount === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg flex flex-col max-h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/60 shrink-0">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <ShieldAlert className="size-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-bold text-foreground">
                Xác nhận thay đổi phân quyền
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                Kiểm tra lại các quyền được thay đổi cho vai trò{' '}
                <strong className="text-foreground font-semibold">
                  {role.role_name || formatRoleName(role.name)}
                </strong>{' '}
                (
                <span className="font-mono text-xs">
                  @{role.role_code || role.name}
                </span>
                ).
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs">
          {/* Affected Users & Immediate Effect Alert */}
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <Users className="size-4 text-primary" />
                <span>Nhân sự bị ảnh hưởng:</span>
              </div>
              <span className="font-mono font-bold text-sm text-foreground tabular-nums">
                {role.user_count ?? role.userCount ?? 0} người dùng
              </span>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-muted-foreground border-t border-border/50 pt-2 leading-relaxed">
              <Zap className="size-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span>
                <strong>Áp dụng ngay lập tức:</strong> Máy chủ sẽ làm mới quyền
                của tất cả nhân sự đang giữ vai trò này ở lượt yêu cầu tiếp theo
                mà không cần đăng nhập lại.
              </span>
            </div>
          </div>

          {/* Removing All Permissions Warning */}
          {isRemovingAll && (
            <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive flex items-start gap-2.5">
              <AlertTriangle className="size-5 shrink-0 mt-0.5 text-destructive" />
              <div className="leading-relaxed text-xs">
                <strong className="font-semibold block mb-0.5">
                  Cảnh báo: Đang bỏ hết toàn bộ quyền!
                </strong>
                Bạn đang bỏ chọn tất cả quyền cho vai trò này. Người dùng mang
                vai trò này sẽ mất toàn bộ quyền truy cập các chức năng.
              </div>
            </div>
          )}

          {/* Diff Summary Count */}
          <div className="flex items-center gap-3 text-xs">
            <span className="text-muted-foreground">Tổng hợp thay đổi:</span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              <PlusCircle className="size-3.5" /> +{addedPermissions.length} cấp
              mới
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
              <MinusCircle className="size-3.5" /> -{removedPermissions.length}{' '}
              thu hồi
            </span>
          </div>

          {/* Added Permissions List */}
          {addedPermissions.length > 0 && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col gap-2">
              <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 text-xs">
                <PlusCircle className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                Quyền cấp thêm ({addedPermissions.length})
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {addedPermissions.map((perm) => (
                  <span
                    key={perm.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-medium"
                    title={`${perm.code}${PERMISSION_METADATA[perm.code]?.description ? `: ${PERMISSION_METADATA[perm.code]?.description}` : ''}`}
                  >
                    +{PERMISSION_METADATA[perm.code]?.title || perm.code}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Removed Permissions List */}
          {removedPermissions.length > 0 && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 flex flex-col gap-2">
              <span className="font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1.5 text-xs">
                <MinusCircle className="size-3.5 text-rose-600 dark:text-rose-400" />
                Quyền thu hồi ({removedPermissions.length})
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {removedPermissions.map((perm) => (
                  <span
                    key={perm.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 font-medium"
                    title={`${perm.code}${PERMISSION_METADATA[perm.code]?.description ? `: ${PERMISSION_METADATA[perm.code]?.description}` : ''}`}
                  >
                    -{PERMISSION_METADATA[perm.code]?.title || perm.code}
                  </span>
                ))}
              </div>
            </div>
          )}
        </DialogBody>

        <DialogFooter className="px-6 py-3.5 border-t border-border/60 bg-muted/20 shrink-0 flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="h-9 text-xs"
          >
            Hủy bỏ
          </Button>
          <Button
            size="sm"
            onClick={onConfirm}
            disabled={isSubmitting || totalChanges === 0}
            variant={isRemovingAll ? 'destructive' : 'primary'}
            className="gap-1.5 h-9 text-xs"
          >
            {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
            Xác nhận & Lưu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

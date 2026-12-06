import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  Trash2,
  AlertTriangle,
  Loader2,
  Users,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { formatRoleName, RoleDetail } from '../types';
import { useDeleteRole } from '../api';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: RoleDetail | null;
  onSuccess?: () => void;
}

export function RoleDeleteDialog({
  open,
  onOpenChange,
  role,
  onSuccess,
}: Props) {
  const navigate = useNavigate();
  const [confirmName, setConfirmName] = useState('');
  const deleteRole = useDeleteRole();
  const isDeleting = deleteRole.isPending;
  const [errorMsg, setErrorMsg] = useState('');

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      setConfirmName('');
      setErrorMsg('');
    }
    onOpenChange(newOpen);
  };

  if (!role) return null;

  const roleName =
    (role as any).role_name || (role as any).name || (role as any).role_code || '';
  const roleCode =
    (role as any).role_code || (role as any).code || (role as any).name || '';
  const isSystemRole = Boolean((role as any).is_system ?? role.isSystem);
  const userCount = Number((role as any).user_count ?? role.userCount ?? 0);
  const hasUsers = userCount > 0;
  const isConfirmed = confirmName.trim() === roleCode;

  const handleDelete = async () => {
    if (isSystemRole || hasUsers || !isConfirmed) return;

    setErrorMsg('');

    try {
      await deleteRole.mutateAsync(role.id);
      toast.success(`Đã xóa vai trò "${roleName}" thành công!`);
      onSuccess?.();
      handleClose(false);
    } catch (e) {
      const { code: serverCode, message } = parseApiError(
        e,
        'Có lỗi xảy ra khi xóa vai trò.',
      );
      if (serverCode === 'ROLE_HAS_USERS') {
        setErrorMsg('Không thể xóa vai trò khi vẫn còn người dùng được gán.');
      } else if (serverCode === 'ROLE_IS_SYSTEM') {
        setErrorMsg('Không thể xóa vai trò gốc của hệ thống.');
      } else {
        setErrorMsg(message);
      }
    }
  };

  const handleNavigateToUsers = () => {
    handleClose(false);
    navigate(`/admin/employees`);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg flex flex-col max-h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/60 shrink-0">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
              <Trash2 className="size-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-bold text-destructive">
                Xóa vai trò người dùng
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                Thao tác xóa vĩnh viễn vai trò{' '}
                <strong className="text-foreground">
                  {formatRoleName(roleName)}
                </strong>{' '}
                (<span className="font-mono text-xs">@{roleCode}</span>).
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs">
          {isSystemRole ? (
            /* Case 1: System role cannot be deleted */
            <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs flex items-start gap-3">
              <ShieldCheck className="size-5 shrink-0 mt-0.5 text-primary" />
              <div className="leading-relaxed">
                <strong className="text-sm font-semibold block mb-1">
                  Vai trò hệ thống được bảo vệ
                </strong>
                Đây là vai trò mặc định của hệ thống ({roleCode}), các luồng
                nghiệp vụ cốt lõi phụ thuộc vào vai trò này nên không thể xóa.
              </div>
            </div>
          ) : hasUsers ? (
            /* Case 2: Role has active users assigned */
            <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-950 dark:text-amber-200 flex flex-col gap-3">
              <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300 text-sm">
                <AlertTriangle className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
                Không thể xóa: Đang có tài khoản sử dụng
              </div>
              <p className="leading-relaxed">
                Hiện đang có{' '}
                <strong className="font-bold">
                  {userCount} tài khoản người dùng
                </strong>{' '}
                đang được gán vai trò này. Để đảm bảo an toàn, hệ thống yêu cầu
                bạn chuyển đổi vai trò cho những người dùng này trước khi xóa.
              </p>
              <div className="p-3 rounded-lg bg-background/80 border border-border flex items-center justify-between gap-3">
                <div className="flex flex-col">
                  <span className="font-semibold text-foreground">
                    Yêu cầu xử lý:
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Chuyển toàn bộ {userCount} nhân sự sang vai trò khác.
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleNavigateToUsers}
                  className="gap-1.5 h-8 text-xs shrink-0"
                >
                  <Users className="size-3.5" />
                  Xem {userCount} nhân sự
                  <ExternalLink className="size-3" />
                </Button>
              </div>
            </div>
          ) : (
            /* Case 3: Role has 0 users, safe to delete with confirmation */
            <>
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border text-xs text-muted-foreground leading-relaxed">
                Hành động này mang tính vĩnh viễn và không thể hoàn tác. Mọi liên
                kết phân quyền của vai trò này sẽ bị hủy bỏ.
              </div>

              <div className="flex flex-col gap-2 p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-xs">
                <span className="text-destructive font-semibold">
                  Để xác nhận xóa, vui lòng nhập chính xác mã vai trò:
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm bg-background px-2 py-1 rounded border select-all text-foreground">
                    {roleCode}
                  </span>
                </div>
                <Input
                  value={confirmName}
                  onChange={(e) => setConfirmName(e.target.value)}
                  placeholder={`Nhập "${roleCode}" để xác nhận`}
                  className="font-mono text-xs h-9 bg-background"
                  disabled={isDeleting}
                  autoFocus
                />
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                  {errorMsg}
                </div>
              )}
            </>
          )}
        </DialogBody>

        <DialogFooter className="px-6 py-3.5 border-t border-border/60 bg-muted/20 shrink-0 flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleClose(false)}
            disabled={isDeleting}
            className="h-9 text-xs"
          >
            {isSystemRole || hasUsers ? 'Đóng' : 'Hủy bỏ'}
          </Button>
          {!isSystemRole && !hasUsers && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting || !isConfirmed}
              className="gap-1.5 h-9 text-xs"
            >
              {isDeleting && <Loader2 className="size-3.5 animate-spin" />}
              Xóa vĩnh viễn
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import { useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { PERMISSIONS } from '@/config/permissions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Clock,
  Plus,
  Edit,
  CheckCircle2,
  XCircle,
  Moon,
  RefreshCw,
  Users,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useShiftTemplates,
  useCreateShiftTemplate,
  useUpdateShiftTemplate,
} from '../attendance/api';
import { ShiftTemplateFormDialog } from './components/shift-template-form-dialog';
import type {
  ShiftTemplate,
  ShiftTemplateCreate,
  ShiftTemplateUpdate,
} from '@/schemas/attendance.schemas';

function formatWorkDays(days: number[]): string {
  if (!days || days.length === 0) return 'Không có';
  const dayNames: Record<number, string> = {
    1: 'T2',
    2: 'T3',
    3: 'T4',
    4: 'T5',
    5: 'T6',
    6: 'T7',
    7: 'CN',
  };
  return days
    .slice()
    .sort((a, b) => a - b)
    .map((d) => dayNames[d] || String(d))
    .join(', ');
}

export function ShiftTemplatesPage() {
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.ATTENDANCE_CONFIG_MANAGE);
  const canRead = canManage || can(PERMISSIONS.ATTENDANCE_READ_ALL);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ShiftTemplate | null>(null);

  const {
    data: templates,
    isLoading,
    refetch,
  } = useShiftTemplates({ enabled: canRead });

  const createMutation = useCreateShiftTemplate();
  const updateMutation = useUpdateShiftTemplate();

  const handleOpenCreate = () => {
    setEditingTemplate(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (template: ShiftTemplate) => {
    setEditingTemplate(template);
    setDialogOpen(true);
  };

  const handleFormSubmit = async (
    data: ShiftTemplateCreate | ShiftTemplateUpdate,
  ) => {
    if (editingTemplate) {
      await updateMutation.mutateAsync({
        id: editingTemplate.shift_template_id,
        body: data as ShiftTemplateUpdate,
      });
      toast.success('Đã cập nhật ca mẫu thành công!');
    } else {
      await createMutation.mutateAsync(data as ShiftTemplateCreate);
      toast.success('Đã tạo ca mẫu mới thành công!');
    }
  };

  if (!canRead) {
    return (
      <div className="container mx-auto p-6 flex flex-col items-center justify-center min-h-[50vh] text-center gap-3">
        <ShieldAlert className="size-12 text-muted-foreground/60" />
        <h2 className="text-lg font-semibold">Không có quyền truy cập</h2>
        <p className="text-sm text-muted-foreground">
          Bạn cần quyền quản lý hoặc xem cấu hình ca (`attendance.config.manage` hoặc `attendance.read.all`).
        </p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Clock className="size-6 text-primary" />
            Ca mẫu văn phòng
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Cấu hình khung giờ làm việc tiêu chuẩn và gán cho khối văn phòng / quản lý
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isLoading}
            className="h-9 gap-1.5"
          >
            <RefreshCw className={`size-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>

          {canManage && (
            <Button
              size="sm"
              onClick={handleOpenCreate}
              className="h-9 gap-1.5"
            >
              <Plus className="size-4" />
              Thêm ca mẫu
            </Button>
          )}
        </div>
      </div>

      {/* Templates Table */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Danh sách ca làm việc mẫu ({templates?.length ?? 0})</span>
          </CardTitle>
          <CardDescription>
            Nhân viên không gán ca riêng sẽ tự động chấm công theo ca mặc định
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên ca</TableHead>
                  <TableHead className="w-32">Mã ca</TableHead>
                  <TableHead>Khung giờ</TableHead>
                  <TableHead>Cho phép trễ</TableHead>
                  <TableHead>Ngày làm việc</TableHead>
                  <TableHead className="text-center">Mặc định</TableHead>
                  <TableHead className="text-center">Trạng thái</TableHead>
                  <TableHead className="text-center">Nhân sự gán</TableHead>
                  {canManage && <TableHead className="text-right">Thao tác</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={canManage ? 9 : 8}>
                        <Skeleton className="h-7 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : !templates || templates.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={canManage ? 9 : 8}
                      className="text-center py-8 text-muted-foreground text-sm"
                    >
                      Chưa có ca mẫu nào được thiết lập.
                    </TableCell>
                  </TableRow>
                ) : (
                  templates.map((tpl) => (
                    <TableRow key={tpl.shift_template_id}>
                      {/* Tên ca */}
                      <TableCell className="font-semibold text-xs text-foreground">
                        {tpl.template_name}
                      </TableCell>

                      {/* Mã ca */}
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {tpl.template_code}
                      </TableCell>

                      {/* Khung giờ */}
                      <TableCell className="whitespace-nowrap text-xs">
                        <div className="flex items-center gap-1.5 font-medium">
                          <span>
                            {tpl.start_time} – {tpl.end_time}
                          </span>
                          {tpl.overnight && (
                            <Badge
                              variant="secondary"
                              className="text-[10px] gap-1 px-1.5 py-0 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400"
                            >
                              <Moon className="size-2.5" />
                              Qua đêm
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      {/* Cho phép trễ */}
                      <TableCell className="text-xs text-muted-foreground">
                        {tpl.grace_minutes} phút
                      </TableCell>

                      {/* Ngày làm việc */}
                      <TableCell className="text-xs font-medium">
                        {formatWorkDays(tpl.work_days)}
                      </TableCell>

                      {/* Mặc định */}
                      <TableCell className="text-center">
                        {tpl.is_default ? (
                          <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] px-2">
                            Mặc định
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </TableCell>

                      {/* Trạng thái */}
                      <TableCell className="text-center">
                        {tpl.is_active ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="size-3.5" /> Đang dùng
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-medium">
                            <XCircle className="size-3.5" /> Đang tắt
                          </span>
                        )}
                      </TableCell>

                      {/* Số nhân sự được gán */}
                      <TableCell className="text-center">
                        <div className="inline-flex items-center gap-1 text-xs text-muted-foreground font-medium">
                          <Users className="size-3.5" />
                          <span>{tpl.assigned_count ?? 0}</span>
                        </div>
                      </TableCell>

                      {/* Thao tác */}
                      {canManage && (
                        <TableCell className="text-right whitespace-nowrap">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(tpl)}
                            className="h-7 text-xs px-2 gap-1 text-primary hover:text-primary"
                          >
                            <Edit className="size-3.5" />
                            Sửa
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Form Dialog */}
      <ShiftTemplateFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        template={editingTemplate}
        onSubmit={handleFormSubmit}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  );
}

export default ShiftTemplatesPage;

import { useState, useMemo } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { PERMISSIONS } from '@/config/permissions';
import { parseApiError } from '@/lib/api-error';
import { useDebounce } from '@/hooks/use-debounce';
import { useMinDelay } from '@/hooks/use-min-delay';
import {
  Card,
  CardContent,
  CardHeader,
  CardTable,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AlertCircle,
  Briefcase,
  Edit2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Position } from '../types';
import { PositionTableSkeleton } from './position-table-skeleton';
import { PositionFormDialog } from './position-form-dialog';
import { PositionDeleteDialog } from './position-delete-dialog';
import { usePositions } from '../api';

interface PositionsPanelProps {
  onFilterUsersByPosition?: (positionName: string) => void;
}

export function PositionsPanel({
  onFilterUsersByPosition,
}: PositionsPanelProps) {
  const { can } = useAuth();

  const canView = true;
  const canManage = can(PERMISSIONS.POSITION_MANAGE);

  // Search state
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput.trim(), 300);

  // Dialog states
  const [formOpen, setFormOpen] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [positionToDelete, setPositionToDelete] = useState<Position | null>(null);

  // Fetch list of positions (unpaginated, sorted A-Z by backend)
  const {
    data: positions = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = usePositions({ enabled: canView, staleTime: 60 * 1000 });

  // Skeleton minimum delay handling
  const { isTableLoading } = useMinDelay({
    isLoading,
    isFetching,
    hasData: positions.length > 0,
    triggerKey: 'users-positions',
    options: {
      initialDelay: 500,
      subsequentDelay: 350,
    },
  });

  // Client-side filtering by name or description
  const filteredPositions = useMemo(() => {
    if (!debouncedSearch) return positions;
    const term = debouncedSearch.toLowerCase();
    return positions.filter(
      (pos) =>
        pos.name.toLowerCase().includes(term) ||
        (pos.description && pos.description.toLowerCase().includes(term)),
    );
  }, [positions, debouncedSearch]);

  const handleOpenCreate = () => {
    setSelectedPosition(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (pos: Position) => {
    setSelectedPosition(pos);
    setFormOpen(true);
  };

  const handleOpenDelete = (pos: Position) => {
    setPositionToDelete(pos);
    setDeleteOpen(true);
  };


  if (!canView) {
    return (
      <Card className="border border-destructive/20 bg-destructive/5">
        <CardContent className="flex flex-col items-center justify-center p-10 text-center">
          <ShieldAlert className="size-10 text-destructive mb-2.5" />
          <h3 className="text-sm font-semibold text-foreground mb-1">
            Không có quyền truy cập
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm">
            Bạn cần quyền <code>positions:view</code> để xem danh sách chức vụ.
            Vui lòng liên hệ quản trị viên.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (isTableLoading) {
    return <PositionTableSkeleton />;
  }

  if (isError) {
    return (
      <Card className="border border-destructive/20 bg-destructive/5">
        <CardContent className="flex flex-col items-center justify-center p-10 text-center">
          <div className="size-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-2.5">
            <AlertCircle className="size-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground mb-1">
            Không thể tải danh sách chức vụ
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mb-3">
            {parseApiError(
              error,
              'Đã xảy ra lỗi khi kết nối tới máy chủ. Vui lòng thử lại.',
            ).message}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="text-xs gap-1.5"
          >
            <RefreshCw className="size-3.5" />
            <span>Thử lại</span>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Card className="border border-border shadow-xs">
        {/* Header toolbar */}
        <CardHeader className="p-4 sm:p-5 border-b border-border bg-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
            {/* Search filter */}
            <div className="relative w-full sm:w-72">
              <Search className="size-3.5 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm chức vụ hoặc mô tả..."
                className="h-9 text-xs ps-8 pe-8 bg-background"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 size-4 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Xóa tìm kiếm"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
                className="h-9 text-xs gap-1.5"
                title="Làm mới dữ liệu"
              >
                <RefreshCw
                  className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`}
                />
                <span className="hidden sm:inline">Làm mới</span>
              </Button>

              {canManage && (
                <Button
                  size="sm"
                  onClick={handleOpenCreate}
                  className="h-9 text-xs gap-1.5"
                >
                  <Plus className="size-3.5" />
                  <span>Thêm chức vụ</span>
                </Button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-muted-foreground">
              Tổng số:{' '}
              <strong className="text-foreground">
                {filteredPositions.length}
              </strong>{' '}
              chức vụ
              {debouncedSearch && ` (lọc từ ${positions.length})`}
            </span>
          </div>
        </CardHeader>

        {/* Table content */}
        <CardTable>
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 select-none">
                  <th className="py-2.5 px-3 w-12 text-center font-bold text-foreground text-xs uppercase tracking-wider">
                    #
                  </th>
                  <th className="py-2.5 px-4 min-w-[180px] font-bold text-foreground text-xs uppercase tracking-wider">
                    Chức vụ
                  </th>
                  <th className="py-2.5 px-4 min-w-[140px] font-bold text-foreground text-xs uppercase tracking-wider">
                    Thuộc vai trò
                  </th>
                  <th className="py-2.5 px-4 min-w-[220px] font-bold text-foreground text-xs uppercase tracking-wider">
                    Mô tả
                  </th>
                  <th className="py-2.5 px-4 min-w-[120px] text-center font-bold text-foreground text-xs uppercase tracking-wider">
                    Số nhân viên
                  </th>
                  {canManage && (
                    <th className="py-2.5 px-4 min-w-[90px] text-center font-bold text-foreground text-xs uppercase tracking-wider">
                      <span className="sr-only">Hành động</span>
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredPositions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canManage ? 6 : 5}
                      className="py-12 text-center text-muted-foreground text-xs"
                    >
                      <div className="flex flex-col items-center justify-center gap-2">
                        <div className="size-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                          <Briefcase className="size-5" />
                        </div>
                        <p className="font-medium text-foreground">
                          {debouncedSearch
                            ? 'Không tìm thấy chức vụ phù hợp với từ khóa'
                            : 'Chưa có chức vụ nào trong hệ thống'}
                        </p>
                        {canManage && !debouncedSearch && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleOpenCreate}
                            className="mt-1 h-8 text-xs gap-1.5"
                          >
                            <Plus className="size-3.5" />
                            <span>Tạo chức vụ đầu tiên</span>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredPositions.map((pos, index) => {
                    const hasUsers = (pos.userCount || 0) > 0;

                    return (
                      <tr
                        key={pos.id}
                        className="hover:bg-muted/15 transition-colors group"
                      >
                        {/* # STT */}
                        <td className="py-3 px-3 text-center font-mono text-[11px] text-muted-foreground">
                          {index + 1}
                        </td>

                        {/* Chức vụ */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span
                              className="font-semibold text-xs text-foreground cursor-pointer hover:text-primary transition-colors"
                              onClick={() => {
                                if (canManage) handleOpenEdit(pos);
                              }}
                              title={canManage ? 'Nhấp để chỉnh sửa' : pos.name}
                            >
                              {pos.name}
                            </span>
                          </div>
                        </td>

                        {/* Thuộc vai trò */}
                        <td className="py-3 px-4">
                          {pos.roleCode ? (
                            <Badge variant="outline" className="text-[11px] font-mono">
                              {pos.roleCode}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground/60 text-xs italic">
                              Không gắn (Tất cả)
                            </span>
                          )}
                        </td>

                        {/* Mô tả */}
                        <td className="py-3 px-4">
                          {pos.description ? (
                            <span
                              className="text-xs text-muted-foreground line-clamp-2 max-w-sm"
                              title={pos.description}
                            >
                              {pos.description}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/40 text-xs italic">
                              —
                            </span>
                          )}
                        </td>

                        {/* Số nhân viên */}
                        <td className="py-3 px-4 text-center">
                          {hasUsers ? (
                            onFilterUsersByPosition ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onFilterUsersByPosition(pos.name)
                                }
                                className="inline-flex items-center gap-1 py-0.5 px-2 rounded-full bg-primary/10 text-primary text-[11px] font-semibold hover:bg-primary/20 transition-colors cursor-pointer"
                                title={`Xem danh sách ${pos.userCount} nhân viên giữ chức vụ này`}
                              >
                                <Users className="size-3" />
                                <span>{pos.userCount}</span>
                              </button>
                            ) : (
                              <Badge
                                variant="secondary"
                                className="font-mono text-[11px] gap-1 px-2 font-semibold"
                              >
                                <Users className="size-3" />
                                <span>{pos.userCount}</span>
                              </Badge>
                            )
                          ) : (
                            <span className="text-muted-foreground/50 text-xs font-mono">
                              0
                            </span>
                          )}
                        </td>

                        {/* Hành động */}
                        {canManage && (
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {/* Nút sửa */}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleOpenEdit(pos)}
                                    className="size-7 p-0 text-muted-foreground hover:text-foreground cursor-pointer"
                                  >
                                    <Edit2 className="size-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent side="top">
                                  <span>Chỉnh sửa chức vụ</span>
                                </TooltipContent>
                              </Tooltip>

                              {/* Nút xóa */}
                              {hasUsers ? (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        disabled
                                        className="size-7 p-0 text-muted-foreground/40 cursor-not-allowed opacity-50"
                                      >
                                        <Trash2 className="size-3.5" />
                                      </Button>
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">
                                    <span>
                                      Không thể xóa chức vụ đang có {pos.userCount} nhân viên
                                    </span>
                                  </TooltipContent>
                                </Tooltip>
                              ) : (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => handleOpenDelete(pos)}
                                      className="size-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">
                                    <span>Xóa chức vụ</span>
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardTable>

        {/* Create & Edit Dialog — cache refresh handled by mutation hooks */}
        <PositionFormDialog
          position={selectedPosition}
          open={formOpen}
          onOpenChange={setFormOpen}
        />

        {/* Delete Confirmation Dialog */}
        <PositionDeleteDialog
          position={positionToDelete}
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          onViewUsersWithPosition={onFilterUsersByPosition}
        />
      </Card>
    </TooltipProvider>
  );
}

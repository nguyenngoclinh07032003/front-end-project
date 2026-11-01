import { useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  Boxes,
  Check,
  EyeOff,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/use-debounce';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  useDeleteInventoryProduct,
  useInventoryProducts,
  useUpdateInventoryProduct,
} from '../../api';
import { INVENTORY_PERMS, INVENTORY_ROUTES } from '../../constants';
import type { InventoryProduct } from '../../types';
import { KindBadge } from '../../components/badges';
import { InventoryEmptyState } from '../../components/common';
import { GuardedDeleteDialog } from '../../components/guarded-delete-dialog';
import { ProductFormDialog } from './product-form-dialog';

export function ProductList() {
  const { can } = useAuth();
  const canManage = can(INVENTORY_PERMS.productsManage);

  const [includeInactive, setIncludeInactive] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 300);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<InventoryProduct | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<InventoryProduct | null>(null);

  const { data: products = [], isLoading, isFetching, refetch } = useInventoryProducts({
    includeInactive,
  });

  const update = useUpdateInventoryProduct();
  const del = useDeleteInventoryProduct();

  const filteredProducts = products.filter((p) => {
    if (!debouncedSearch) return true;
    return (
      p.code.toLowerCase().includes(debouncedSearch) ||
      p.name.toLowerCase().includes(debouncedSearch) ||
      (p.setup?.note && p.setup.note.toLowerCase().includes(debouncedSearch))
    );
  });

  const handleToggleActive = async (p: InventoryProduct) => {
    if (!canManage) return;
    try {
      await update.mutateAsync({
        id: p.id,
        dto: { isActive: !p.isActive },
      });
      toast.success(
        !p.isActive
          ? `Đã bật mặt hàng ${p.code}`
          : `Đã tắt (ẩn) mặt hàng ${p.code}`,
      );
    } catch {
      toast.error('Không thể cập nhật trạng thái mặt hàng');
    }
  };

  const openCreate = () => {
    setEditingProduct(null);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã hoặc tên mặt hàng..."
              className="h-9 bg-background pl-9 pr-8 text-xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3 text-xs">
            <Switch
              size="sm"
              checked={includeInactive}
              onCheckedChange={setIncludeInactive}
            />
            <span>Hiện cả mặt hàng đã tắt</span>
          </label>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            className="h-9 px-2.5"
            disabled={isFetching}
            onClick={async () => {
              await refetch();
              toast.success('Đã làm mới danh mục');
            }}
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`}
            />
          </Button>

          {canManage && (
            <Button size="sm" className="h-9 gap-1.5 text-xs" onClick={openCreate}>
              <Plus className="size-4" /> Thêm mặt hàng
            </Button>
          )}
        </div>
      </div>

      {/* Grid of Product Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="animate-pulse border border-border/60 p-4">
              <div className="h-5 w-1/3 rounded bg-muted mb-3" />
              <div className="h-4 w-2/3 rounded bg-muted mb-2" />
              <div className="h-3 w-1/2 rounded bg-muted mb-4" />
              <div className="h-8 rounded bg-muted/60" />
            </Card>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <Card className="border border-border">
          <CardContent className="p-6">
            <InventoryEmptyState
              filtered={Boolean(debouncedSearch)}
              onResetFilters={() => setSearch('')}
              title="Không có mặt hàng nào"
              description="Danh mục mặt hàng số (GPT, Netflix, Adobe...) quản lý tiền tố mã và cấu hình đặc thù khi nhập kho."
              action={
                canManage ? (
                  <Button size="sm" className="gap-1.5 text-xs" onClick={openCreate}>
                    <Plus className="size-4" /> Thêm mặt hàng đầu tiên
                  </Button>
                ) : undefined
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((p) => {
            const hasSetup = p.setup !== null;
            return (
              <Card
                key={p.id}
                className={`relative flex flex-col justify-between border transition-all ${
                  !p.isActive
                    ? 'border-dashed border-border/80 bg-muted/15 opacity-70'
                    : 'border-border bg-card shadow-xs hover:border-primary/40'
                }`}
              >
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-mono text-xs font-bold text-primary ring-1 ring-primary/20">
                        {p.code}
                      </span>
                      <div className="min-w-0">
                        <CardTitle className="truncate text-sm font-semibold text-foreground">
                          {p.name}
                        </CardTitle>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <KindBadge kind={p.kind} />
                        </div>
                      </div>
                    </div>

                    {canManage && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            mode="icon"
                            size="sm"
                            className="size-7"
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40 text-xs">
                          <DropdownMenuItem
                            onClick={() => {
                              setEditingProduct(p);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil className="size-3.5 mr-2" /> Sửa cấu hình
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleToggleActive(p)}>
                            {p.isActive ? (
                              <>
                                <EyeOff className="size-3.5 mr-2" /> Tắt (ẩn)
                              </>
                            ) : (
                              <>
                                <Check className="size-3.5 mr-2" /> Bật lại
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setDeletingProduct(p)}
                          >
                            <Trash2 className="size-3.5 mr-2" /> Xoá mặt hàng
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-2.5 p-4 py-2 text-xs">
                  {/* Item Count & Sellable Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`${INVENTORY_ROUTES.items}?productId=${p.id}`}
                      className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                    >
                      <Boxes className="size-3.5 text-primary" />
                      <strong>{p.itemCount}</strong> món trong kho
                    </Link>

                    <div className="flex items-center gap-1">
                      {!p.isActive && (
                        <Badge variant="secondary" size="xs">
                          Đã tắt
                        </Badge>
                      )}
                      {!p.isSellable && (
                        <Badge variant="warning" appearance="light" size="xs">
                          Nguyên liệu
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Setup details */}
                  <div className="space-y-1 rounded-md border border-border/60 bg-muted/30 p-2 text-[11px] text-muted-foreground">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Settings2 className="size-3 text-muted-foreground" />
                        Cấu hình:
                      </span>
                      {hasSetup ? (
                        <span className="font-medium text-foreground">
                          {p.setup?.defaultDurationMonths
                            ? `${p.setup.defaultDurationMonths} tháng`
                            : 'Không đặt hạn'}
                        </span>
                      ) : (
                        <span className="italic text-amber-600 dark:text-amber-400">
                          Chưa có (seed)
                        </span>
                      )}
                    </div>

                    {hasSetup && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {p.setup?.requiresHotmail && (
                          <Badge variant="destructive" appearance="outline" size="xs">
                            Cần Hotmail
                          </Badge>
                        )}
                        {p.setup?.hasStoragePlan && (
                          <Badge variant="info" appearance="outline" size="xs">
                            Có dung lượng
                          </Badge>
                        )}
                        {p.setup?.hasProfiles && (
                          <Badge variant="primary" appearance="outline" size="xs">
                            Profile/PIN
                          </Badge>
                        )}
                        {p.setup?.hasMembers && (
                          <Badge variant="success" appearance="outline" size="xs">
                            {p.setup.defaultSlots
                              ? `${p.setup.defaultSlots} ghế`
                              : 'Có ghế'}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>

                <CardFooter className="flex items-center justify-between border-t border-border/60 p-3 pt-2 text-[10px] text-muted-foreground">
                  <span>Thứ tự: {p.sortOrder}</span>
                  <Link
                    to={`${INVENTORY_ROUTES.items}?productId=${p.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    Xem kho →
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* Form Dialog */}
      <ProductFormDialog
        open={formOpen}
        onOpenChange={(v) => {
          setFormOpen(v);
          if (!v) setEditingProduct(null);
        }}
        product={editingProduct}
      />

      {/* Delete / Guarded Dialog */}
      {deletingProduct && (
        <GuardedDeleteDialog
          open
          onOpenChange={(v) => !v && setDeletingProduct(null)}
          title="Xoá mặt hàng?"
          subject={
            <span>
              <strong>{deletingProduct.name}</strong> (Mã{' '}
              <span className="font-mono">{deletingProduct.code}</span>)
            </span>
          }
          dependantCount={deletingProduct.itemCount}
          dependantNoun="món hàng đã nhập"
          blockedCode="INVENTORY_PRODUCT_HAS_ITEMS"
          onDelete={() => del.mutateAsync(deletingProduct.id)}
          successMessage={`Đã xoá mặt hàng ${deletingProduct.code}`}
          fallback={{
            label: 'Tắt mặt hàng (Ẩn)',
            description: (
              <>
                Mặt hàng này đang có hàng trong kho trỏ vào. Thay vì xoá, hãy{' '}
                <strong>Tắt mặt hàng</strong> để ẩn khỏi form nhập hàng mới, bảo
                toàn toàn bộ dữ liệu lịch sử.
              </>
            ),
            run: () =>
              update.mutateAsync({
                id: deletingProduct.id,
                dto: { isActive: false },
              }),
            successMessage: `Đã tắt mặt hàng ${deletingProduct.code}`,
          }}
        />
      )}
    </div>
  );
}

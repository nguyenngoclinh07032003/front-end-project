import { useMemo, useRef, useState } from 'react';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  EyeOff,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  closestCenter,
  defaultDropAnimationSideEffects,
  DndContext,
  DragEndEvent,
  DragMoveEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  CardToolbar,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { EmptyState } from '@/components/common/empty-state';
import {
  arrayMove,
  calculateReorderPayload,
  findItemInTree,
  flattenTree,
  getDescendantIds,
  getProjection,
} from '../tree-utils';
import { AdminMenuItem } from '../types';
import { MenuTreeNodeView, SortableMenuTreeNode } from './menu-tree-node';

interface Props {
  items: AdminMenuItem[];
  selectedItem: AdminMenuItem | null;
  onSelect: (item: AdminMenuItem) => void;
  onOpenCreate: (targetParentId?: number | null) => void;
  onReorder: (
    items: { id: string | number; parentId: string | number | null; sortOrder: number }[],
  ) => Promise<void>;
  isReordering: boolean;
}

const INDENTATION_WIDTH = 24;

export function MenuTree({
  items,
  selectedItem,
  onSelect,
  onOpenCreate,
  onReorder,
  isReordering,
}: Props) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string | number>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyHidden, setOnlyHidden] = useState(false);

  const [activeId, setActiveId] = useState<string | number | null>(null);
  const [overId, setOverId] = useState<string | number | null>(null);
  const [offsetLeft, setOffsetLeft] = useState<number>(0);
  const offsetLeftRef = useRef<number>(0);

  const isFiltering = Boolean(searchTerm.trim()) || onlyHidden;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 3,
      },
    }),
  );

  // Full flattened tree (uncollapsed) for counting & search
  const allFlattenedItems = useMemo(() => flattenTree(items, 1), [items]);
  const hiddenCount = useMemo(
    () => allFlattenedItems.filter((f) => !f.item.isActive).length,
    [allFlattenedItems],
  );

  // Flattened tree respecting collapsed nodes (or search/filter)
  const flattenedItems = useMemo(() => {
    if (!isFiltering) {
      return flattenTree(items, 1, collapsedIds);
    }
    const term = searchTerm.toLowerCase().trim();
    return allFlattenedItems.filter(({ item }) => {
      if (onlyHidden && item.isActive) return false;
      if (!term) return true;
      const titleMatch = (item.title || '').toLowerCase().includes(term);
      const keyMatch = (item.key || '').toLowerCase().includes(term);
      const pathMatch = (item.path || '').toLowerCase().includes(term);
      return titleMatch || keyMatch || pathMatch;
    });
  }, [items, collapsedIds, isFiltering, searchTerm, onlyHidden, allFlattenedItems]);

  // When dragging an item, hide its descendants from sortable list to prevent cycles
  const descendantIds = useMemo(() => {
    if (!activeId) return [];
    const activeItem = findItemInTree(items, activeId);
    return activeItem ? getDescendantIds(activeItem) : [];
  }, [activeId, items]);

  const sortableItems = useMemo(() => {
    if (!activeId) return flattenedItems;
    const descIdSet = new Set(descendantIds.map(String));
    return flattenedItems.filter((i) => !descIdSet.has(String(i.id)));
  }, [flattenedItems, descendantIds, activeId]);

  // Projected position while dragging (for live preview)
  const projected = useMemo(() => {
    if (!activeId || !overId) return null;
    return getProjection(
      sortableItems,
      activeId,
      overId,
      offsetLeft,
      INDENTATION_WIDTH,
    );
  }, [sortableItems, activeId, overId, offsetLeft]);

  const activeFlatItem = useMemo(() => {
    if (!activeId) return null;
    return flattenedItems.find((i) => String(i.id) === String(activeId)) || null;
  }, [activeId, flattenedItems]);

  const handleToggleCollapse = (id: string | number) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleAll = () => {
    if (collapsedIds.size > 0) {
      setCollapsedIds(new Set());
    } else {
      // Collect all item IDs that have children
      const allParentIds = new Set<string | number>();
      const collect = (list: AdminMenuItem[]) => {
        for (const it of list) {
          if (it.children && it.children.length > 0) {
            allParentIds.add(it.id);
            collect(it.children);
          }
        }
      };
      collect(items);
      setCollapsedIds(allParentIds);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const id = event.active.id as string | number;
    setActiveId(id);
    setOverId(id);
    setOffsetLeft(0);
    offsetLeftRef.current = 0;
  };

  const handleDragMove = (event: DragMoveEvent) => {
    setOffsetLeft(event.delta.x);
    offsetLeftRef.current = event.delta.x;
  };

  const handleDragOver = (event: DragOverEvent) => {
    setOverId(event.over ? (event.over.id as string | number) : null);
  };

  const handleDragCancel = () => {
    setActiveId(null);
    setOverId(null);
    setOffsetLeft(0);
    offsetLeftRef.current = 0;
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    const dragOffset = offsetLeftRef.current;

    setActiveId(null);
    setOverId(null);
    setOffsetLeft(0);
    offsetLeftRef.current = 0;

    if (!over) return;

    const activeIdVal = active.id as string | number;
    const overIdVal = over.id as string | number;
    const activeItem = findItemInTree(items, activeIdVal);
    if (!activeItem) return;

    // Calculate projection synchronously at the exact drop moment
    const currentProjected = getProjection(
      sortableItems,
      activeIdVal,
      overIdVal,
      dragOffset,
      INDENTATION_WIDTH,
    );
    if (!currentProjected) return;

    const activeIndex = sortableItems.findIndex((i) => String(i.id) === String(activeIdVal));
    const overIndex = sortableItems.findIndex((i) => String(i.id) === String(overIdVal));
    if (activeIndex === -1 || overIndex === -1) return;

    const didPositionChange = activeIndex !== overIndex;
    const currentParentKey =
      currentProjected.parentId == null ? null : String(currentProjected.parentId);
    const activeParentKey =
      activeItem.parentId == null ? null : String(activeItem.parentId);
    const didParentChange = currentParentKey !== activeParentKey;

    if (!didPositionChange && !didParentChange) return;

    // Apply the projected reorder locally
    const reordered = arrayMove(sortableItems, activeIndex, overIndex);
    reordered[overIndex] = {
      ...reordered[overIndex],
      depth: currentProjected.depth,
      parentId: currentProjected.parentId as any,
    };

    // Calculate all affected siblings for PATCH /menu/admin/order
    const payload = calculateReorderPayload(
      reordered,
      activeIdVal,
      currentProjected.parentId,
      items,
    );

    if (payload.length > 0) {
      await onReorder(payload as any);
    }
  };

  return (
    <Card className="border border-border h-full flex flex-col overflow-hidden shadow-xs">
      <CardHeader className="py-3.5 px-4 border-b border-border flex items-center justify-between gap-2 shrink-0">
        <CardHeading>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                Cấu trúc Menu
              </h2>
              <Badge
                variant="secondary"
                size="xs"
                className="font-mono text-[10px] px-1.5 tabular-nums"
              >
                {allFlattenedItems.length} mục
              </Badge>
              {isReordering && (
                <Loader2 className="size-3.5 animate-spin text-primary ml-0.5" />
              )}
            </div>
            <span className="text-[11px] text-muted-foreground font-normal">
              Kéo thả để đổi thứ tự & phân cấp (tối đa 3 cấp)
            </span>
          </div>
        </CardHeading>
        <CardToolbar className="flex gap-1.5">
          {items.length > 0 && !isFiltering && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
              onClick={handleToggleAll}
              title={
                collapsedIds.size > 0 ? 'Mở rộng tất cả' : 'Thu gọn tất cả'
              }
            >
              {collapsedIds.size > 0 ? (
                <>
                  <ChevronsUpDown className="size-3.5" />
                  <span className="hidden sm:inline">Mở rộng</span>
                </>
              ) : (
                <>
                  <ChevronsDownUp className="size-3.5" />
                  <span className="hidden sm:inline">Thu gọn</span>
                </>
              )}
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            size="sm"
            className="h-8 px-2.5 text-xs gap-1"
            onClick={() => onOpenCreate(null)}
            disabled={isReordering}
            title="Thêm mục menu gốc mới"
          >
            <Plus className="size-3.5" /> Thêm
          </Button>
        </CardToolbar>
      </CardHeader>

      {/* Quick Search & Hidden Filter Bar */}
      {items.length > 0 && (
        <div className="px-3 py-2 border-b border-border/70 bg-muted/20 flex items-center gap-2 shrink-0">
          <div className="relative flex-1 min-w-0">
            <Search className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo tên, mã hoặc đường dẫn..."
              className="h-8 text-xs ps-8 pe-7 bg-background"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute end-2 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="Xóa từ khóa"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
          {hiddenCount > 0 && (
            <Button
              type="button"
              variant={onlyHidden ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setOnlyHidden(!onlyHidden)}
              className={cn(
                'h-8 px-2 text-[11px] gap-1 shrink-0',
                onlyHidden &&
                  'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
              )}
              title="Chỉ xem các mục đang bị ẩn"
            >
              <EyeOff className="size-3" />
              <span className="tabular-nums">Đã ẩn ({hiddenCount})</span>
            </Button>
          )}
        </div>
      )}

      <CardContent className="p-2.5 grow overflow-hidden flex flex-col min-h-0">
        <ScrollArea className="h-full pr-2">
          {items.length === 0 ? (
            <EmptyState
              icon={<Plus className="size-6" />}
              title="Chưa có mục menu nào"
              description="Bắt đầu bằng cách thêm mục menu đầu tiên cho thanh điều hướng."
              action={
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="h-8 text-xs gap-1"
                  onClick={() => onOpenCreate(null)}
                >
                  <Plus className="size-3.5" />
                  Thêm mục menu
                </Button>
              }
            />
          ) : sortableItems.length === 0 ? (
            <EmptyState
              icon={<Search className="size-6" />}
              title="Không tìm thấy mục menu"
              description="Không có mục nào khớp với từ khóa hoặc bộ lọc hiện tại."
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={() => {
                    setSearchTerm('');
                    setOnlyHidden(false);
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  Đặt lại bộ lọc
                </Button>
              }
            />
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragMove={handleDragMove}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
            >
              <SortableContext
                items={sortableItems.map((i) => i.id)}
                strategy={verticalListSortingStrategy}
                disabled={isReordering || isFiltering}
              >
                <div
                  className={cn(
                    'flex flex-col gap-0.5 py-0.5 transition-opacity',
                    isReordering && 'opacity-60 pointer-events-none',
                  )}
                >
                  {sortableItems.map((item) => (
                    <SortableMenuTreeNode
                      key={item.id}
                      flatItem={item}
                      depth={
                        String(item.id) === String(activeId) && projected
                          ? projected.depth
                          : item.depth
                      }
                      indentationWidth={INDENTATION_WIDTH}
                      isSelected={String(selectedItem?.id) === String(item.id)}
                      onSelect={onSelect}
                      onAddChild={(parentId) => onOpenCreate(parentId)}
                      isCollapsed={collapsedIds.has(item.id)}
                      onToggleCollapse={() => handleToggleCollapse(item.id)}
                      isDragging={String(item.id) === String(activeId)}
                      disabled={isReordering || isFiltering}
                    />
                  ))}
                </div>
              </SortableContext>

              <DragOverlay
                dropAnimation={{
                  sideEffects: defaultDropAnimationSideEffects({
                    styles: {
                      active: {
                        opacity: '0.4',
                      },
                    },
                  }),
                }}
              >
                {activeFlatItem ? (
                  <div className="w-full">
                    <MenuTreeNodeView
                      item={activeFlatItem.item}
                      depth={projected ? projected.depth : activeFlatItem.depth}
                      indentationWidth={INDENTATION_WIDTH}
                      hasChildren={activeFlatItem.hasChildren}
                      isCollapsed={collapsedIds.has(activeFlatItem.id)}
                      isSelected={false}
                      isOverlay={true}
                    />
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

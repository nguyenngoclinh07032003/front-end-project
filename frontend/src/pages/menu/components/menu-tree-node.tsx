import React from 'react';
import { FlattenedItem } from '../tree-utils';
import { AdminMenuItem } from '../types';
import {
  ChevronRight,
  ChevronDown,
  Circle,
  GripVertical,
  Layers,
  ExternalLink,
  Plus,
} from 'lucide-react';
import { UniversalIcon } from '@/layouts/demo1/components/universal-icon';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface NodeViewProps {
  item: AdminMenuItem;
  depth: number;
  indentationWidth?: number;
  hasChildren: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: (e: React.MouseEvent) => void;
  isSelected?: boolean;
  onSelect?: (item: AdminMenuItem) => void;
  onAddChild?: (parentId: number) => void;
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>;
  isDragging?: boolean;
  isOverlay?: boolean;
  dragDisabled?: boolean;
}

export function MenuTreeNodeView({
  item,
  depth,
  indentationWidth = 24,
  hasChildren,
  isCollapsed = false,
  onToggleCollapse,
  isSelected = false,
  onSelect,
  onAddChild,
  dragHandleProps,
  isDragging = false,
  isOverlay = false,
  dragDisabled = false,
}: NodeViewProps) {
  const paddingLeft = (depth - 1) * indentationWidth + 8;
  const canAddChild = Boolean(
    onAddChild && depth <= 2 && item.type !== 'separator' && !isOverlay,
  );

  return (
    <div
      className={cn(
        'group relative flex items-center gap-1.5 py-1.5 px-2 rounded-lg border text-xs transition-all select-none cursor-pointer',
        isSelected
          ? 'bg-primary/10 border-primary/40 text-foreground font-medium shadow-2xs'
          : 'border-transparent hover:bg-muted/60 text-foreground',
        !item.isActive && 'opacity-65',
        isDragging && 'opacity-30 border-dashed border-primary/60 bg-muted/30',
        isOverlay &&
          'bg-card border-primary shadow-lg ring-2 ring-primary/20 cursor-grabbing',
      )}
      style={{ paddingLeft: `${paddingLeft}px` }}
      onClick={() => onSelect?.(item)}
    >
      {/* Visual indentation guide lines for nested items */}
      {depth > 1 && (
        <span
          className="absolute top-1/2 -translate-y-1/2 w-2.5 h-px bg-border group-hover:bg-muted-foreground/40 pointer-events-none"
          style={{ left: `${(depth - 1) * indentationWidth - 4}px` }}
        />
      )}

      {/* Drag Handle */}
      <div
        {...(dragDisabled ? {} : dragHandleProps)}
        className={cn(
          'size-6 flex items-center justify-center -ml-1 shrink-0 rounded transition-colors touch-none',
          dragDisabled
            ? 'text-muted-foreground/25 cursor-not-allowed'
            : 'text-muted-foreground/50 hover:text-foreground cursor-grab active:cursor-grabbing hover:bg-muted',
        )}
        onClick={(e) => e.stopPropagation()}
        title={
          dragDisabled
            ? 'Xóa bộ lọc để kéo thả sắp xếp'
            : 'Kéo để đổi thứ tự hoặc phân cấp'
        }
      >
        <GripVertical className="size-3.5" />
      </div>

      {/* Expand/Collapse Chevron or Dot */}
      <button
        type="button"
        className={cn(
          'size-5 flex items-center justify-center shrink-0 rounded transition-colors',
          hasChildren
            ? 'text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer'
            : 'text-muted-foreground/30 cursor-default',
        )}
        onClick={(e) => {
          if (hasChildren && onToggleCollapse) {
            e.stopPropagation();
            onToggleCollapse(e);
          }
        }}
      >
        {hasChildren ? (
          isCollapsed ? (
            <ChevronRight className="size-3.5" />
          ) : (
            <ChevronDown className="size-3.5" />
          )
        ) : (
          <Circle className="size-1.5 fill-muted-foreground/40 text-muted-foreground/40" />
        )}
      </button>

      {/* Item Icon / Separator Line */}
      {item.type === 'item' && (
        <div
          className={cn(
            'size-5 flex items-center justify-center shrink-0',
            isSelected ? 'text-primary' : 'text-muted-foreground',
          )}
        >
          {item.icon ? (
            <UniversalIcon icon={item.icon} className="size-4" />
          ) : (
            <Circle className="size-2 text-muted-foreground/50" />
          )}
        </div>
      )}

      {item.type === 'separator' && (
        <div className="w-5 border-b-2 border-dashed border-muted-foreground/40 shrink-0" />
      )}

      {/* Title & Path */}
      <div className="flex items-center gap-1.5 grow min-w-0">
        <span
          className={cn(
            'truncate',
            item.type === 'heading' &&
              'uppercase text-[10px] font-bold text-muted-foreground tracking-wider',
            item.type === 'separator' &&
              'italic text-[11px] text-muted-foreground/80 font-mono',
            !item.isActive && 'line-through text-muted-foreground',
          )}
          title={item.title || item.key}
        >
          {item.type === 'separator'
            ? '--- Dải phân cách ---'
            : item.title || item.key}
        </span>

        {item.type === 'item' && item.path && (
          <span className="text-[10px] text-muted-foreground/75 font-mono truncate hidden xl:inline max-w-[120px]">
            {item.path}
          </span>
        )}
      </div>

      {/* Badges / Chips + Quick Add Child */}
      <div className="flex items-center gap-1 shrink-0 ml-auto">
        {item.type === 'item' && item.isCollapse && (
          <Badge
            variant="outline"
            className="text-[9px] py-0 px-1 font-normal text-muted-foreground gap-0.5"
          >
            <Layers className="size-2.5" />
            Nhóm
          </Badge>
        )}

        {item.type === 'item' && item.isExternal && (
          <Badge
            variant="outline"
            className="text-[9px] py-0 px-1 font-normal text-muted-foreground gap-0.5"
          >
            <ExternalLink className="size-2.5" />
            Ngoài
          </Badge>
        )}

        {(item.permission || (item as any).permission_code) && (
          <Badge
            variant="secondary"
            className="text-[9px] py-0 px-1 font-mono font-normal text-muted-foreground hidden 2xl:inline-flex"
            title={`Quyền yêu cầu: ${item.permission || (item as any).permission_code}`}
          >
            {item.permission || (item as any).permission_code}
          </Badge>
        )}

        {!item.isActive && (
          <Badge
            variant="secondary"
            className="text-[9px] py-0 px-1 text-muted-foreground bg-muted font-normal"
            title="Đang ẩn khỏi menu thanh bên"
          >
            Đã ẩn
          </Badge>
        )}

        {canAddChild && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddChild?.(item.id);
            }}
            className="size-5 rounded flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
            title={`Thêm mục con trong "${item.title || item.key}"`}
          >
            <Plus className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

interface SortableNodeProps {
  flatItem: FlattenedItem;
  depth: number;
  indentationWidth?: number;
  isSelected: boolean;
  onSelect: (item: AdminMenuItem) => void;
  onAddChild?: (parentId: number) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isDragging?: boolean;
  disabled?: boolean;
}

export function SortableMenuTreeNode({
  flatItem,
  depth,
  indentationWidth = 24,
  isSelected,
  onSelect,
  onAddChild,
  isCollapsed,
  onToggleCollapse,
  isDragging,
  disabled = false,
}: SortableNodeProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isNodeDragging,
  } = useSortable({
    id: flatItem.id,
    disabled,
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <MenuTreeNodeView
        item={flatItem.item}
        depth={depth}
        indentationWidth={indentationWidth}
        hasChildren={flatItem.hasChildren}
        isCollapsed={isCollapsed}
        onToggleCollapse={onToggleCollapse}
        isSelected={isSelected}
        onSelect={onSelect}
        onAddChild={onAddChild}
        dragHandleProps={{ ...attributes, ...listeners }}
        isDragging={isDragging || isNodeDragging}
        dragDisabled={disabled}
      />
    </div>
  );
}

"use client";

import { useState, DragEvent } from "react";

export interface KanbanItem {
  id: string;
  status: string;
  [key: string]: any;
}

export interface KanbanColumn {
  id: string;
  title: string;
  color: string;
}

interface KanbanBoardProps<T extends KanbanItem> {
  items: T[];
  columns: KanbanColumn[];
  onItemMove: (itemId: string, newStatus: string) => void;
  renderCard: (item: T) => React.ReactNode;
  disabled?: boolean;
  className?: string;
}

export default function KanbanBoard<T extends KanbanItem>({
  items,
  columns,
  onItemMove,
  renderCard,
  disabled = false,
  className = "",
}: KanbanBoardProps<T>) {
  const [draggedItem, setDraggedItem] = useState<T | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);

  const getItemsByStatus = (status: string): T[] => {
    return items.filter((item) => item.status === status);
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>, item: T) => {
    if (disabled) return;
    setDraggedItem(item);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>, columnId: string) => {
    e.preventDefault();
    if (disabled || !draggedItem) return;
    setDragOverColumn(columnId);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    // Only clear if leaving the column container, not child elements
    if (e.currentTarget === e.target) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, columnId: string) => {
    e.preventDefault();
    if (disabled || !draggedItem) return;

    if (draggedItem.status !== columnId) {
      onItemMove(draggedItem.id, columnId);
    }

    setDraggedItem(null);
    setDragOverColumn(null);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverColumn(null);
  };

  return (
    <div className={`flex gap-4 overflow-x-auto pb-4 ${className}`}>
      {columns.map((column) => {
        const columnItems = getItemsByStatus(column.id);
        const isDragOver = dragOverColumn === column.id;
        const canDrop = draggedItem && draggedItem.status !== column.id;

        return (
          <div
            key={column.id}
            className="flex-shrink-0 w-80"
          >
            {/* Column Header */}
            <div className={`flex items-center justify-between mb-4 px-4 py-3 rounded-xl bg-${column.color}-500/10 border border-${column.color}-500/20`}>
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full bg-${column.color}-500`} />
                <h3 className="font-semibold text-white">{column.title}</h3>
              </div>
              <span className={`text-xs px-2 py-1 rounded-lg bg-${column.color}-500/20 text-${column.color}-300`}>
                {columnItems.length}
              </span>
            </div>

            {/* Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDragEnter={(e) => handleDragEnter(e, column.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, column.id)}
              className={`
                min-h-[500px] p-4 rounded-xl transition-all duration-200
                ${isDragOver && canDrop
                  ? "bg-blue-500/10 border-2 border-dashed border-blue-500"
                  : "bg-white/5 border-2 border-transparent"
                }
              `}
            >
              <div className="space-y-3">
                {columnItems.length === 0 ? (
                  <div className="text-center py-8 text-white/40 text-sm">
                    {isDragOver && canDrop ? "Drop here" : "No items"}
                  </div>
                ) : (
                  columnItems.map((item) => (
                    <div
                      key={item.id}
                      draggable={!disabled}
                      onDragStart={(e) => handleDragStart(e, item)}
                      onDragEnd={handleDragEnd}
                      className={`
                        transition-all duration-200
                        ${!disabled ? "cursor-move hover:scale-[1.02]" : "cursor-default"}
                        ${draggedItem?.id === item.id ? "opacity-50 rotate-2" : "opacity-100"}
                      `}
                    >
                      {renderCard(item)}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

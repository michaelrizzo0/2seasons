/**
 * 2 Seasons HVAC - UI Component Library
 *
 * A collection of reusable, styled components following the design system.
 * All components feature glass morphism styling and are optimized for HVAC workflows.
 */

// Status & Badge Components
export { default as StatusBadge } from "./StatusBadge";
export type { StatusType } from "./StatusBadge";

export { default as EquipmentBadge } from "./EquipmentBadge";
export type { EquipmentType } from "./EquipmentBadge";

// Card Components
export { default as InfoCard } from "./InfoCard";
export type { InfoCardColor } from "./InfoCard";

export { default as ActionCard } from "./ActionCard";

// State Components
export { default as EmptyState } from "./EmptyState";
export { default as LoadingSpinner } from "./LoadingSpinner";
export { default as MessageBox } from "./MessageBox";

// Drag & Drop Components
export { default as FileDropzone } from "./FileDropzone";
export { default as DraggableList } from "./DraggableList";
export type { DraggableItem } from "./DraggableList";

export { default as KanbanBoard } from "./KanbanBoard";
export type { KanbanItem, KanbanColumn } from "./KanbanBoard";

// Alert Components
export { Alert, AlertTitle, AlertDescription } from "./alert";
export type { AlertProps, AlertTitleProps, AlertDescriptionProps } from "./alert";

// Tabs Components
export { Tabs, TabsList, TabsTrigger, TabsContent } from "./tabs";
export type { TabsProps, TabsListProps, TabsTriggerProps, TabsContentProps } from "./tabs";

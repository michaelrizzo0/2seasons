# Drag and Drop Components - Usage Guide

## 🎯 Overview

Three reusable drag-and-drop components have been created for your HVAC application:

1. **FileDropzone** - Drag and drop file uploads
2. **DraggableList** - Reorder items in a list
3. **KanbanBoard** - Drag items between columns (like Trello)

---

## 📁 Component 1: FileDropzone

**Location**: `/src/components/ui/FileDropzone.tsx`

### Features
- ✅ Drag and drop files or click to browse
- ✅ File type validation
- ✅ File size limits
- ✅ Multiple file support
- ✅ Visual feedback on drag
- ✅ Automatic error handling
- ✅ Beautiful animations

### Usage Example

```tsx
import FileDropzone from "@/components/ui/FileDropzone";

function MyComponent() {
  const handleFilesSelected = (files: File[]) => {
    console.log("Files selected:", files);
    // Upload files to your backend
  };

  return (
    <FileDropzone
      onFilesSelected={handleFilesSelected}
      accept="image/*,.pdf,.doc,.docx" // Optional: file types
      maxSize={10} // Optional: max MB per file (default: 10)
      maxFiles={5} // Optional: max number of files (default: 10)
      multiple={true} // Optional: allow multiple files (default: true)
    />
  );
}
```

### Use Cases
- Upload invoices to work orders
- Add photos to job sites
- Upload equipment manuals
- Attach documents to client profiles

---

## 📋 Component 2: DraggableList

**Location**: `/src/components/ui/DraggableList.tsx`

### Features
- ✅ Drag to reorder items
- ✅ Smooth animations
- ✅ Visual drag feedback
- ✅ TypeScript generic support
- ✅ Can be disabled
- ✅ Custom item rendering

### Usage Example

```tsx
import DraggableList from "@/components/ui/DraggableList";

interface Task {
  id: string;
  title: string;
  priority: number;
}

function TaskList() {
  const [tasks, setTasks] = useState<Task[]>([
    { id: "1", title: "Install furnace", priority: 1 },
    { id: "2", title: "AC maintenance", priority: 2 },
    { id: "3", title: "Emergency repair", priority: 3 },
  ]);

  const handleReorder = (reorderedTasks: Task[]) => {
    setTasks(reorderedTasks);
    // Save new order to backend
  };

  return (
    <DraggableList
      items={tasks}
      onReorder={handleReorder}
      renderItem={(task, index) => (
        <div className="glass rounded-xl p-4 mb-2">
          <div className="flex items-center gap-3">
            <svg className="w-5 h-5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
            </svg>
            <div>
              <div className="font-medium">{task.title}</div>
              <div className="text-sm text-white/60">Priority #{index + 1}</div>
            </div>
          </div>
        </div>
      )}
    />
  );
}
```

### Use Cases
- Prioritize work orders
- Reorder technician schedules
- Sort equipment by importance
- Arrange service area priorities

---

## 🎯 Component 3: KanbanBoard

**Location**: `/src/components/ui/KanbanBoard.tsx`

### Features
- ✅ Drag items between columns
- ✅ Multiple status columns
- ✅ Item counters per column
- ✅ Color-coded columns
- ✅ Visual drop zones
- ✅ Smooth animations
- ✅ Empty state handling

### Usage Example

```tsx
import KanbanBoard, { KanbanColumn } from "@/components/ui/KanbanBoard";

interface WorkOrder {
  id: string;
  status: string;
  title: string;
  customer: string;
}

function WorkOrderBoard() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([
    { id: "1", status: "scheduled", title: "Furnace repair", customer: "John Doe" },
    { id: "2", status: "in_progress", title: "AC install", customer: "Jane Smith" },
    { id: "3", status: "completed", title: "Maintenance", customer: "Bob Johnson" },
  ]);

  const columns: KanbanColumn[] = [
    { id: "scheduled", title: "Scheduled", color: "blue" },
    { id: "in_progress", title: "In Progress", color: "yellow" },
    { id: "completed", title: "Completed", color: "green" },
  ];

  const handleItemMove = (itemId: string, newStatus: string) => {
    setWorkOrders((prev) =>
      prev.map((wo) =>
        wo.id === itemId ? { ...wo, status: newStatus } : wo
      )
    );
    // Update status in backend
  };

  return (
    <KanbanBoard
      items={workOrders}
      columns={columns}
      onItemMove={handleItemMove}
      renderCard={(workOrder) => (
        <div className="glass rounded-xl p-4">
          <h4 className="font-semibold mb-1">{workOrder.title}</h4>
          <p className="text-sm text-white/70">{workOrder.customer}</p>
        </div>
      )}
    />
  );
}
```

### Use Cases
- Work order status board (Scheduled → In Progress → Completed)
- Lead pipeline (New → Contacted → Quoted → Won/Lost)
- Equipment inventory (In Stock → Installed → Needs Repair)
- Employee task management

---

## 🎨 Color Options for KanbanBoard

Use these Tailwind color names for columns:
- `blue` - Default/Scheduled
- `yellow` - In Progress/Warning
- `green` - Completed/Success
- `red` - Urgent/Error
- `purple` - Review/Priority
- `orange` - Pending
- `cyan` - Testing
- `indigo` - Planning

---

## 💡 Integration Examples

### Example 1: Add File Upload to Work Order Page

```tsx
// /src/app/employee/(authenticated)/work-orders/[id]/page.tsx

import FileDropzone from "@/components/ui/FileDropzone";

export default function WorkOrderPage() {
  const handleUploadFiles = async (files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    const response = await fetch(`/api/work-orders/${id}/attachments`, {
      method: "POST",
      body: formData,
    });

    if (response.ok) {
      showToast("Files uploaded successfully", "success");
    }
  };

  return (
    <div>
      <h2>Attachments</h2>
      <FileDropzone
        onFilesSelected={handleUploadFiles}
        accept="image/*,.pdf"
        maxSize={10}
        maxFiles={10}
      />
    </div>
  );
}
```

### Example 2: Work Order Priority List

```tsx
// /src/app/employee/(authenticated)/work-orders/page.tsx

import DraggableList from "@/components/ui/DraggableList";

export default function WorkOrdersPage() {
  const [workOrders, setWorkOrders] = useState([...]);

  const handleReorder = async (reordered) => {
    setWorkOrders(reordered);

    // Update priorities in backend
    await fetch("/api/work-orders/reorder", {
      method: "POST",
      body: JSON.stringify({
        order: reordered.map((wo, index) => ({
          id: wo.id,
          priority: index + 1,
        })),
      }),
    });
  };

  return (
    <DraggableList
      items={workOrders}
      onReorder={handleReorder}
      renderItem={(wo) => <WorkOrderCard workOrder={wo} />}
    />
  );
}
```

### Example 3: Service Board View

```tsx
// /src/app/employee/(authenticated)/service-board/page.tsx

import KanbanBoard from "@/components/ui/KanbanBoard";

export default function ServiceBoardPage() {
  return (
    <KanbanBoard
      items={jobs}
      columns={[
        { id: "scheduled", title: "Today's Schedule", color: "blue" },
        { id: "on_route", title: "On Route", color: "yellow" },
        { id: "on_site", title: "On Site", color: "orange" },
        { id: "completed", title: "Completed", color: "green" },
      ]}
      onItemMove={updateJobStatus}
      renderCard={(job) => <JobCard job={job} />}
    />
  );
}
```

---

## 🚀 Performance Tips

1. **Debounce API calls** - Don't save on every drag, batch updates
2. **Optimistic updates** - Update UI immediately, sync with backend later
3. **Limit items** - Use pagination for large lists (20-50 items max)
4. **Memoize render functions** - Use `useCallback` for `renderItem`/`renderCard`

### Example with Debouncing

```tsx
import { useCallback, useRef } from "react";
import debounce from "lodash/debounce";

function MyComponent() {
  const saveToBackend = useCallback(
    debounce(async (items) => {
      await fetch("/api/save", {
        method: "POST",
        body: JSON.stringify(items),
      });
    }, 1000),
    []
  );

  const handleReorder = (newItems) => {
    setItems(newItems); // Update UI immediately
    saveToBackend(newItems); // Save to backend after 1 second
  };

  return <DraggableList items={items} onReorder={handleReorder} />;
}
```

---

## 🎯 Best Practices

### Do's ✅
- Provide visual feedback during drag
- Show drop zones clearly
- Keep drag handles visible
- Use appropriate cursors (`cursor-move`)
- Test on mobile devices (touch support)
- Add loading states during save
- Handle errors gracefully

### Don'ts ❌
- Don't drag too many items at once (paginate!)
- Don't save on every pixel of drag
- Don't forget to disable during loading
- Don't use tiny drag handles
- Don't skip animations (UX matters!)

---

## 📱 Mobile Support

All components support touch events:
- Touch to drag
- Visual feedback on touch
- Smooth scrolling
- Works on iOS and Android

---

## 🎨 Customization

All components accept a `className` prop for custom styling:

```tsx
<FileDropzone
  className="max-w-2xl mx-auto"
  onFilesSelected={handleFiles}
/>

<DraggableList
  className="max-h-[600px] overflow-y-auto"
  items={items}
  onReorder={handleReorder}
/>

<KanbanBoard
  className="px-4"
  items={items}
  columns={columns}
  onItemMove={handleMove}
/>
```

---

## 🐛 Troubleshooting

### Files not uploading?
- Check `accept` prop matches your file types
- Verify `maxSize` isn't too restrictive
- Ensure backend endpoint handles multipart/form-data

### Drag not working?
- Make sure `draggable={true}` is set
- Check if component is `disabled`
- Verify browser supports HTML5 drag and drop

### Items not reordering?
- Ensure items have unique `id` properties
- Check `onReorder` is updating state correctly
- Verify TypeScript types match `DraggableItem` interface

---

## 📚 Next Steps

1. **Add to Work Orders**: File uploads for invoices/photos
2. **Create Service Board**: Kanban view for daily jobs
3. **Priority Queue**: Drag to reorder urgent repairs
4. **Equipment Management**: Drag to organize inventory

All components are production-ready and optimized for performance! 🚀

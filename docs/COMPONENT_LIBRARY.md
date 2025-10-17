# 2 Seasons HVAC - Component Library Guide

## 🎨 Overview

A professional component library built specifically for HVAC management workflows. All components feature:
- ✅ Glass morphism design system
- ✅ HVAC-themed color coding
- ✅ TypeScript support
- ✅ Accessibility features
- ✅ Responsive design
- ✅ Smooth animations

---

## 📦 Installation

All components are ready to use! Simply import from the UI library:

```tsx
import { StatusBadge, InfoCard, EmptyState } from "@/components/ui";
```

---

## 🎯 Components

### 1. StatusBadge

Display work order or booking statuses with automatic color coding.

**Props:**
- `status` - "scheduled" | "in_progress" | "completed" | "cancelled" | "emergency"
- `label?` - Custom label (defaults to status name)
- `showDot?` - Show status indicator dot (default: true)
- `className?` - Additional CSS classes

**Examples:**

```tsx
import { StatusBadge } from "@/components/ui";

// Basic usage
<StatusBadge status="scheduled" />

// With custom label
<StatusBadge status="in_progress" label="Working" />

// Without dot
<StatusBadge status="completed" showDot={false} />

// Emergency with animation
<StatusBadge status="emergency" />
```

**Visual:**
- 🔵 Scheduled - Blue badge
- 🟡 In Progress - Amber badge
- 🟢 Completed - Green badge
- ⚫ Cancelled - Gray badge
- 🔴 Emergency - Red badge with pulse animation

---

### 2. EquipmentBadge

Display equipment types with color coding and icons.

**Props:**
- `type` - "Furnace" | "AC" | "Heat Pump" | "Mini Split" | "Thermostat" | "Boiler" | "Water Heater" | "Air Handler"
- `showIcon?` - Show equipment icon (default: true)
- `className?` - Additional CSS classes

**Examples:**

```tsx
import { EquipmentBadge } from "@/components/ui";

<EquipmentBadge type="Furnace" />
<EquipmentBadge type="AC" showIcon={false} />
<EquipmentBadge type="Heat Pump" />
```

**Visual:**
- 🔥 Furnace - Orange with flame icon
- ❄️ AC - Sky blue with cloud icon
- ⚡ Heat Pump - Purple with lightning icon
- 🌊 Mini Split - Cyan with cloud icon
- 🕐 Thermostat - Yellow with clock icon

---

### 3. InfoCard

Display statistics and key metrics with icons and optional trends.

**Props:**
- `icon` - React node (SVG icon)
- `value` - String or number to display
- `label` - Description text
- `color?` - "blue" | "orange" | "green" | "purple"
- `trend?` - `{ value: string, isPositive: boolean }`
- `onClick?` - Make card clickable
- `className?` - Additional CSS classes

**Examples:**

```tsx
import { InfoCard } from "@/components/ui";

<InfoCard
  icon={
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  }
  value="24"
  label="Today's Appointments"
  color="blue"
  trend={{ value: "+12%", isPositive: true }}
/>

<InfoCard
  icon={<MoneyIcon />}
  value="$12,450"
  label="Monthly Revenue"
  color="green"
  onClick={() => router.push('/reports')}
/>
```

**Use Cases:**
- Dashboard statistics
- Revenue metrics
- Appointment counts
- Equipment inventory
- Work order summaries

---

### 4. ActionCard

Clickable cards for navigation or actions.

**Props:**
- `icon?` - React node (optional icon)
- `title` - Card title
- `description` - Card description
- `onClick` - Click handler
- `badge?` - Optional badge component
- `className?` - Additional CSS classes

**Examples:**

```tsx
import { ActionCard, StatusBadge } from "@/components/ui";

<ActionCard
  icon={
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  }
  title="Schedule Service"
  description="Book a new appointment for a client"
  onClick={() => router.push('/schedule')}
  badge={<StatusBadge status="emergency" />}
/>
```

**Features:**
- Hover lift animation
- Keyboard accessible (Enter/Space)
- Right arrow indicator
- Optional icon and badge

---

### 5. EmptyState

Display when there's no data available.

**Props:**
- `icon?` - React node or emoji string
- `title` - Empty state title
- `description?` - Optional description
- `action?` - `{ label: string, onClick: () => void }`
- `className?` - Additional CSS classes

**Examples:**

```tsx
import { EmptyState } from "@/components/ui";

// With emoji
<EmptyState
  icon="🔧"
  title="No work orders found"
  description="Get started by creating your first work order"
  action={{
    label: "Create Work Order",
    onClick: () => router.push('/work-orders/new')
  }}
/>

// With SVG icon
<EmptyState
  icon={<SearchIcon />}
  title="No results found"
  description="Try adjusting your search criteria"
/>
```

---

### 6. LoadingSpinner

Animated loading indicator.

**Props:**
- `size?` - "sm" | "md" | "lg" (default: "md")
- `label?` - Optional loading text
- `className?` - Additional CSS classes

**Examples:**

```tsx
import { LoadingSpinner } from "@/components/ui";

// Basic spinner
<LoadingSpinner />

// Large with label
<LoadingSpinner size="lg" label="Loading work orders..." />

// Small inline
<LoadingSpinner size="sm" />
```

---

### 7. MessageBox

Display success, error, warning, or info messages.

**Props:**
- `type` - "success" | "error" | "warning" | "info"
- `title?` - Optional title
- `message` - Message text or React node
- `icon?` - Custom icon (defaults provided)
- `onClose?` - Close button handler
- `className?` - Additional CSS classes

**Examples:**

```tsx
import { MessageBox } from "@/components/ui";

// Success message
<MessageBox
  type="success"
  title="Success!"
  message="Your work order has been created successfully."
/>

// Error with close button
<MessageBox
  type="error"
  title="Error"
  message="Failed to save. Please try again."
  onClose={() => setError(null)}
/>

// Warning
<MessageBox
  type="warning"
  message="This equipment needs maintenance within 30 days."
/>

// Info
<MessageBox
  type="info"
  message="New updates are available. Click here to learn more."
/>
```

---

## 🎨 Design System Integration

### CSS Custom Properties

All components use design system tokens from `globals.css`:

```css
/* HVAC Brand Colors */
--brand-primary: #0066CC;      /* Trust Blue */
--brand-secondary: #FF6B35;    /* Warm Orange */
--brand-accent: #00A8E8;       /* Cool Cyan */

/* Status Colors */
--status-scheduled: #3B82F6;
--status-in-progress: #F59E0B;
--status-completed: #10B981;
--status-emergency: #EF4444;

/* Equipment Colors */
--equipment-furnace: #F97316;
--equipment-ac: #0EA5E9;
--equipment-heat-pump: #8B5CF6;
```

### Utility Classes

Use these pre-built classes for consistency:

```css
/* Status Badges */
.status-scheduled
.status-in-progress
.status-completed
.status-emergency

/* Equipment Badges */
.equipment-furnace
.equipment-ac
.equipment-heat-pump

/* Cards */
.info-card
.action-card

/* States */
.empty-state
.spinner

/* Hover Effects */
.hover-lift
.hover-scale
.hover-glow

/* Gradients */
.gradient-primary
.gradient-warm
.gradient-cool
```

---

## 📱 Responsive Design

All components are mobile-responsive and follow these breakpoints:

```css
sm: 640px   /* Small devices */
md: 768px   /* Tablets */
lg: 1024px  /* Laptops */
xl: 1280px  /* Desktops */
```

---

## ♿ Accessibility

All components include:
- ✅ Semantic HTML
- ✅ ARIA labels where needed
- ✅ Keyboard navigation support
- ✅ Focus indicators
- ✅ Color contrast compliance (WCAG AA)

---

## 🎯 Real-World Examples

### Dashboard Stats Grid

```tsx
import { InfoCard } from "@/components/ui";

export default function Dashboard() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <InfoCard
        icon={<CalendarIcon />}
        value={todayAppointments}
        label="Today's Appointments"
        color="blue"
        trend={{ value: "+3", isPositive: true }}
      />

      <InfoCard
        icon={<WrenchIcon />}
        value={activeWorkOrders}
        label="Active Work Orders"
        color="orange"
      />

      <InfoCard
        icon={<DollarIcon />}
        value={`$${monthlyRevenue}`}
        label="Monthly Revenue"
        color="green"
        trend={{ value: "+12%", isPositive: true }}
      />

      <InfoCard
        icon={<UserIcon />}
        value={totalClients}
        label="Total Clients"
        color="purple"
      />
    </div>
  );
}
```

### Work Order List with Status

```tsx
import { StatusBadge, EquipmentBadge, EmptyState } from "@/components/ui";

export default function WorkOrdersList({ orders }: { orders: WorkOrder[] }) {
  if (orders.length === 0) {
    return (
      <EmptyState
        icon="🔧"
        title="No work orders found"
        description="Create your first work order to get started"
        action={{
          label: "Create Work Order",
          onClick: () => router.push('/work-orders/new')
        }}
      />
    );
  }

  return (
    <div className="space-y-3">
      {orders.map((order) => (
        <div key={order.id} className="glass rounded-xl2 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">{order.title}</h3>
              <div className="flex items-center gap-2 mt-2">
                <StatusBadge status={order.status} />
                <EquipmentBadge type={order.equipment_type} />
              </div>
            </div>
            <div className="text-right">
              <div className="font-medium">${order.total}</div>
              <div className="text-sm text-white/60">{order.client_name}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
```

### Loading State

```tsx
import { LoadingSpinner } from "@/components/ui";

export default function WorkOrdersPage() {
  const { data: orders, isLoading } = useWorkOrders();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" label="Loading work orders..." />
      </div>
    );
  }

  return <WorkOrdersList orders={orders} />;
}
```

### Success/Error Feedback

```tsx
import { MessageBox } from "@/components/ui";

export default function WorkOrderForm() {
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      {success && (
        <MessageBox
          type="success"
          title="Success!"
          message="Work order created successfully."
          onClose={() => setSuccess(false)}
        />
      )}

      {error && (
        <MessageBox
          type="error"
          title="Error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {/* Form fields */}
    </>
  );
}
```

---

## 🚀 Performance Tips

1. **Import only what you need:**
   ```tsx
   import { StatusBadge } from "@/components/ui";
   // NOT: import * as UI from "@/components/ui";
   ```

2. **Memoize expensive renders:**
   ```tsx
   const MemoizedInfoCard = memo(InfoCard);
   ```

3. **Use proper keys in lists:**
   ```tsx
   {orders.map(order => (
     <StatusBadge key={order.id} status={order.status} />
   ))}
   ```

---

## 📖 Next Steps

1. **Browse the component files** in `/src/components/ui/` for implementation details
2. **Check `globals.css`** for available utility classes
3. **Read `DESIGN_SYSTEM.md`** for color palette and design guidelines
4. **See `DRAG_DROP_GUIDE.md`** for drag-and-drop component usage

---

**Your component library is production-ready!** 🎉

All components follow HVAC industry best practices and are optimized for your workflow.

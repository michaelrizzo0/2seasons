# UI GUIDELINES - FOUNDATIONS (Part 1 of 3)
# T2 Seasons HVAC Business Management System

**Version:** 1.0.0
**Last Updated:** October 13, 2025
**Tech Stack:** Next.js 15.5.4 + React 19 + TypeScript + Tailwind CSS 4.1

---

## 📚 Related Documentation

This document is **Part 1 of 3** in the UI Guidelines series:

- **Part 1: FOUNDATIONS** (this document) - Design philosophy, colors, typography, spacing
- **Part 2: [COMPONENTS](./UI_GUIDELINES_COMPONENTS.md)** - Component library specifications
- **Part 3: [PATTERNS](./UI_GUIDELINES_PATTERNS.md)** - Interaction patterns, accessibility, module-specific patterns

---

## 📋 Table of Contents

1. [Design Philosophy & Principles](#design-philosophy--principles)
2. [Color System](#color-system)
3. [Typography Scale & Fonts](#typography-scale--fonts)
4. [Spacing & Layout Grid](#spacing--layout-grid)

---

## 🎨 Design Philosophy & Principles

### Core Design Values

**1. Apple Human Interface Guidelines Inspired**
- Clean, minimalist interfaces
- Translucent backdrop blur effects
- Smooth, purposeful animations (200ms standard)
- Full-height sidebars with reorderable navigation
- Blue/purple gradient active states
- Glass morphism styling on public pages

**2. Dual Interface Strategy**
- **Public Pages:** Marketing-focused with glass morphism, gradient backgrounds
- **Employee Portal:** Productivity-focused with data density, quick actions

**3. Information Hierarchy**
- Primary actions: Prominent buttons (blue gradients)
- Secondary actions: Ghost/outline buttons
- Tertiary actions: Text links or icon buttons
- Destructive actions: Red color system

**4. Productivity First**
- Keyboard shortcuts everywhere (⌘K for search/commands)
- Quick action buttons on dashboards
- Inline editing where possible
- Minimal clicks to complete tasks

**5. Professional Yet Approachable**
- Serious enough for business operations
- Friendly enough for customer-facing
- Technical without being intimidating

---

## 🎨 Color System

### Light Theme

#### Primary Colors
```css
--primary-50: #eff6ff;   /* Lightest blue */
--primary-100: #dbeafe;
--primary-200: #bfdbfe;
--primary-300: #93c5fd;
--primary-400: #60a5fa;
--primary-500: #3b82f6;  /* Brand blue */
--primary-600: #2563eb;  /* Primary actions */
--primary-700: #1d4ed8;
--primary-800: #1e40af;
--primary-900: #1e3a8a;  /* Darkest blue */
```

#### Neutral Colors (Grays)
```css
--gray-50: #f9fafb;      /* Backgrounds */
--gray-100: #f3f4f6;     /* Secondary backgrounds */
--gray-200: #e5e7eb;     /* Borders */
--gray-300: #d1d5db;     /* Disabled states */
--gray-400: #9ca3af;     /* Placeholders */
--gray-500: #6b7280;     /* Secondary text */
--gray-600: #4b5563;     /* Body text */
--gray-700: #374151;
--gray-800: #1f2937;     /* Headings */
--gray-900: #111827;     /* Primary text */
```

#### Semantic Colors
```css
/* Success (Green) */
--success-50: #f0fdf4;
--success-500: #22c55e;  /* Success messages, completed status */
--success-600: #16a34a;  /* Success actions */
--success-700: #15803d;

/* Warning (Orange/Amber) */
--warning-50: #fffbeb;
--warning-500: #f59e0b;  /* Warning messages */
--warning-600: #d97706;  /* Furnace equipment badge */
--warning-700: #b45309;

/* Error (Red) */
--error-50: #fef2f2;
--error-500: #ef4444;    /* Error messages, emergency flags */
--error-600: #dc2626;    /* Destructive actions */
--error-700: #b91c1c;

/* Info (Cyan) */
--info-50: #ecfeff;
--info-500: #06b6d4;     /* Info messages, AC equipment, mini-split */
--info-600: #0891b2;
--info-700: #0e7490;

/* Purple (Heat Pump, Secondary Brand) */
--purple-500: #a855f7;   /* Heat pump equipment badge */
--purple-600: #9333ea;

/* Yellow (Thermostat) */
--yellow-500: #eab308;   /* Thermostat equipment badge */

/* Green (Humidifier) */
--green-500: #10b981;    /* Humidifier equipment badge */
```

### Dark Theme

#### Primary Colors
```css
--dark-primary-400: #60a5fa;
--dark-primary-500: #3b82f6;  /* Brand blue (same) */
--dark-primary-600: #2563eb;
```

#### Neutral Colors
```css
--dark-bg-primary: #0f172a;    /* Main background (slate-900) */
--dark-bg-secondary: #1e293b;  /* Cards, elevated surfaces (slate-800) */
--dark-bg-tertiary: #334155;   /* Hover states (slate-700) */

--dark-border: #334155;        /* Borders (slate-700) */
--dark-border-light: #475569;  /* Lighter borders (slate-600) */

--dark-text-primary: #f1f5f9;  /* Primary text (slate-100) */
--dark-text-secondary: #cbd5e1; /* Secondary text (slate-300) */
--dark-text-tertiary: #94a3b8; /* Tertiary text (slate-400) */
```

#### Semantic Colors (Dark)
```css
/* Slightly adjusted for dark backgrounds */
--dark-success-500: #22c55e;
--dark-warning-500: #f59e0b;
--dark-error-500: #ef4444;
--dark-info-500: #06b6d4;
```

### Equipment Type Colors

Equipment badges use specific colors for instant recognition:

```typescript
const EQUIPMENT_COLORS = {
  furnace: {
    bg: 'bg-orange-100 dark:bg-orange-900/20',
    text: 'text-orange-700 dark:text-orange-400',
    border: 'border-orange-300 dark:border-orange-700'
  },
  ac: {
    bg: 'bg-blue-100 dark:bg-blue-900/20',
    text: 'text-blue-700 dark:text-blue-400',
    border: 'border-blue-300 dark:border-blue-700'
  },
  heatPump: {
    bg: 'bg-purple-100 dark:bg-purple-900/20',
    text: 'text-purple-700 dark:text-purple-400',
    border: 'border-purple-300 dark:border-purple-700'
  },
  miniSplit: {
    bg: 'bg-cyan-100 dark:bg-cyan-900/20',
    text: 'text-cyan-700 dark:text-cyan-400',
    border: 'border-cyan-300 dark:border-cyan-700'
  },
  humidifier: {
    bg: 'bg-green-100 dark:bg-green-900/20',
    text: 'text-green-700 dark:text-green-400',
    border: 'border-green-300 dark:border-green-700'
  },
  thermostat: {
    bg: 'bg-yellow-100 dark:bg-yellow-900/20',
    text: 'text-yellow-700 dark:text-yellow-400',
    border: 'border-yellow-300 dark:border-yellow-700'
  },
  other: {
    bg: 'bg-gray-100 dark:bg-gray-800',
    text: 'text-gray-700 dark:text-gray-400',
    border: 'border-gray-300 dark:border-gray-700'
  }
};
```

### Calendar Color Coding

Two color coding modes available:

**By Technician:**
```typescript
const TECH_COLORS = [
  '#3b82f6', // Blue
  '#10b981', // Green
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#84cc16', // Lime
];
```

**By Service Type:**
```typescript
const SERVICE_COLORS = {
  installation: '#3b82f6',    // Blue
  repair: '#ef4444',          // Red
  maintenance: '#10b981',     // Green
  inspection: '#f59e0b',      // Amber
  emergency: '#dc2626',       // Dark red
  consultation: '#8b5cf6',    // Violet
};
```

### Status Colors

Consistent status indication across all modules:

```typescript
const STATUS_COLORS = {
  // Booking/Work Order Status
  scheduled: {
    bg: 'bg-blue-100 dark:bg-blue-900/20',
    text: 'text-blue-700 dark:text-blue-400',
    dot: 'bg-blue-500'
  },
  inProgress: {
    bg: 'bg-yellow-100 dark:bg-yellow-900/20',
    text: 'text-yellow-700 dark:text-yellow-400',
    dot: 'bg-yellow-500'
  },
  completed: {
    bg: 'bg-green-100 dark:bg-green-900/20',
    text: 'text-green-700 dark:text-green-400',
    dot: 'bg-green-500'
  },
  cancelled: {
    bg: 'bg-gray-100 dark:bg-gray-800',
    text: 'text-gray-700 dark:text-gray-400',
    dot: 'bg-gray-500'
  },

  // Invoice Status
  draft: {
    bg: 'bg-gray-100 dark:bg-gray-800',
    text: 'text-gray-700 dark:text-gray-400',
    dot: 'bg-gray-500'
  },
  unpaid: {
    bg: 'bg-amber-100 dark:bg-amber-900/20',
    text: 'text-amber-700 dark:text-amber-400',
    dot: 'bg-amber-500'
  },
  partial: {
    bg: 'bg-orange-100 dark:bg-orange-900/20',
    text: 'text-orange-700 dark:text-orange-400',
    dot: 'bg-orange-500'
  },
  paid: {
    bg: 'bg-green-100 dark:bg-green-900/20',
    text: 'text-green-700 dark:text-green-400',
    dot: 'bg-green-500'
  },
  overdue: {
    bg: 'bg-red-100 dark:bg-red-900/20',
    text: 'text-red-700 dark:text-red-400',
    dot: 'bg-red-500'
  },
  void: {
    bg: 'bg-gray-100 dark:bg-gray-800',
    text: 'text-gray-500 dark:text-gray-600',
    dot: 'bg-gray-400'
  },

  // PTO Request Status
  pending: {
    bg: 'bg-yellow-100 dark:bg-yellow-900/20',
    text: 'text-yellow-700 dark:text-yellow-400',
    dot: 'bg-yellow-500'
  },
  approved: {
    bg: 'bg-green-100 dark:bg-green-900/20',
    text: 'text-green-700 dark:text-green-400',
    dot: 'bg-green-500'
  },
  rejected: {
    bg: 'bg-red-100 dark:bg-red-900/20',
    text: 'text-red-700 dark:text-red-400',
    dot: 'bg-red-500'
  }
};
```

### Glass Morphism (Public Pages)

Used on homepage, booking wizard, and marketing pages:

```css
.glass-card {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);
}

/* Dark theme variant */
.glass-card-dark {
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
```

---

## 📝 Typography Scale & Fonts

### Font Families

```css
/* System font stack for optimal performance */
--font-sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
  "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;

--font-mono: ui-monospace, SFMono-Regular, "SF Mono", Monaco,
  Consolas, "Liberation Mono", "Courier New", monospace;
```

### Type Scale

Based on Tailwind CSS defaults with semantic naming:

```typescript
const TYPOGRAPHY = {
  // Display (Hero headings)
  'display-2xl': {
    fontSize: '4.5rem',      // 72px
    lineHeight: '1',
    fontWeight: '800',
    letterSpacing: '-0.02em'
  },
  'display-xl': {
    fontSize: '3.75rem',     // 60px
    lineHeight: '1',
    fontWeight: '800',
    letterSpacing: '-0.02em'
  },
  'display-lg': {
    fontSize: '3rem',        // 48px
    lineHeight: '1.1',
    fontWeight: '700',
    letterSpacing: '-0.01em'
  },

  // Headings
  h1: {
    fontSize: '2.25rem',     // 36px
    lineHeight: '2.5rem',    // 40px
    fontWeight: '700',
    letterSpacing: '-0.01em'
  },
  h2: {
    fontSize: '1.875rem',    // 30px
    lineHeight: '2.25rem',   // 36px
    fontWeight: '600',
    letterSpacing: '-0.01em'
  },
  h3: {
    fontSize: '1.5rem',      // 24px
    lineHeight: '2rem',      // 32px
    fontWeight: '600'
  },
  h4: {
    fontSize: '1.25rem',     // 20px
    lineHeight: '1.75rem',   // 28px
    fontWeight: '600'
  },
  h5: {
    fontSize: '1.125rem',    // 18px
    lineHeight: '1.75rem',   // 28px
    fontWeight: '600'
  },
  h6: {
    fontSize: '1rem',        // 16px
    lineHeight: '1.5rem',    // 24px
    fontWeight: '600'
  },

  // Body text
  'body-xl': {
    fontSize: '1.25rem',     // 20px
    lineHeight: '1.875rem',  // 30px
    fontWeight: '400'
  },
  'body-lg': {
    fontSize: '1.125rem',    // 18px
    lineHeight: '1.75rem',   // 28px
    fontWeight: '400'
  },
  'body-base': {
    fontSize: '1rem',        // 16px
    lineHeight: '1.5rem',    // 24px
    fontWeight: '400'
  },
  'body-sm': {
    fontSize: '0.875rem',    // 14px
    lineHeight: '1.25rem',   // 20px
    fontWeight: '400'
  },
  'body-xs': {
    fontSize: '0.75rem',     // 12px
    lineHeight: '1rem',      // 16px
    fontWeight: '400'
  },

  // Special purpose
  label: {
    fontSize: '0.875rem',    // 14px
    lineHeight: '1.25rem',   // 20px
    fontWeight: '500'
  },
  caption: {
    fontSize: '0.75rem',     // 12px
    lineHeight: '1rem',      // 16px
    fontWeight: '400'
  },
  overline: {
    fontSize: '0.75rem',     // 12px
    lineHeight: '1rem',      // 16px
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },

  // Code/Monospace
  code: {
    fontSize: '0.875rem',    // 14px
    lineHeight: '1.25rem',   // 20px
    fontWeight: '400',
    fontFamily: 'var(--font-mono)'
  }
};
```

### Text Color Classes

```css
/* Light theme */
.text-primary { color: var(--gray-900); }        /* Headings, primary text */
.text-secondary { color: var(--gray-600); }      /* Body text */
.text-tertiary { color: var(--gray-500); }       /* Captions, less important */
.text-disabled { color: var(--gray-400); }       /* Disabled states */

/* Dark theme */
.dark .text-primary { color: var(--dark-text-primary); }
.dark .text-secondary { color: var(--dark-text-secondary); }
.dark .text-tertiary { color: var(--dark-text-tertiary); }
.dark .text-disabled { color: var(--gray-600); }
```

### Usage Guidelines

**Headers:**
- Page titles: `h1` (36px, bold)
- Section headers: `h2` (30px, semibold)
- Card titles: `h3` (24px, semibold)
- Subsection headers: `h4` (20px, semibold)

**Body:**
- Primary content: `body-base` (16px)
- Secondary content: `body-sm` (14px)
- Captions/metadata: `caption` (12px)

**Data Tables:**
- Table headers: `body-sm` (14px, medium weight)
- Table cells: `body-sm` (14px, regular)
- Row metadata: `caption` (12px)

**Forms:**
- Labels: `label` (14px, medium weight)
- Input text: `body-base` (16px)
- Helper text: `body-sm` (14px)
- Error messages: `body-sm` (14px, red)

---

## 📏 Spacing & Layout Grid

### Spacing Scale

Based on Tailwind CSS spacing (0.25rem = 4px base):

```typescript
const SPACING = {
  0: '0px',
  1: '0.25rem',    // 4px  - Tight spacing
  2: '0.5rem',     // 8px  - Extra small gap
  3: '0.75rem',    // 12px - Small gap
  4: '1rem',       // 16px - Default gap
  5: '1.25rem',    // 20px - Medium gap
  6: '1.5rem',     // 24px - Large gap
  8: '2rem',       // 32px - Extra large gap
  10: '2.5rem',    // 40px - Section spacing
  12: '3rem',      // 48px - Large section spacing
  16: '4rem',      // 64px - Extra large section
  20: '5rem',      // 80px - Page section
  24: '6rem',      // 96px - Large page section
};
```

### Component Spacing Standards

```typescript
const COMPONENT_SPACING = {
  // Button internal padding
  button: {
    sm: 'px-3 py-1.5',      // 12px × 6px
    md: 'px-4 py-2',        // 16px × 8px
    lg: 'px-6 py-3',        // 24px × 12px
    xl: 'px-8 py-4'         // 32px × 16px
  },

  // Card padding
  card: {
    sm: 'p-4',              // 16px all sides
    md: 'p-6',              // 24px all sides
    lg: 'p-8',              // 32px all sides
  },

  // Modal padding
  modal: {
    header: 'px-6 py-4',    // 24px × 16px
    body: 'px-6 py-4',      // 24px × 16px
    footer: 'px-6 py-4'     // 24px × 16px
  },

  // Form field spacing
  form: {
    fieldGap: 'space-y-4',          // 16px between fields
    labelGap: 'mb-2',                // 8px label to input
    helperGap: 'mt-1.5',             // 6px input to helper text
    sectionGap: 'space-y-6'          // 24px between sections
  },

  // Table spacing
  table: {
    cellPadding: 'px-6 py-4',       // 24px × 16px
    headerPadding: 'px-6 py-3',     // 24px × 12px
    rowGap: 'border-b'
  },

  // List spacing
  list: {
    itemGap: 'space-y-2',           // 8px between items
    itemPadding: 'px-4 py-3'        // 16px × 12px
  }
};
```

### Layout Grid

**Desktop Sidebar Layout:**
```typescript
const SIDEBAR_LAYOUT = {
  sidebar: {
    width: '256px',              // 16rem - Fixed width
    collapsed: '64px',           // 4rem - Icon-only mode
    padding: 'p-4',              // 16px internal padding
    itemHeight: 'h-10'           // 40px per nav item
  },

  content: {
    maxWidth: '1280px',          // Max content width (xl)
    padding: {
      mobile: 'p-4',             // 16px on mobile
      desktop: 'p-6'             // 24px on desktop
    }
  }
};
```

**Container Widths:**
```css
.container-sm { max-width: 640px; }   /* Small forms, modals */
.container-md { max-width: 768px; }   /* Medium content */
.container-lg { max-width: 1024px; }  /* Large content */
.container-xl { max-width: 1280px; }  /* Dashboard pages */
.container-2xl { max-width: 1536px; } /* Wide dashboards */
.container-full { max-width: 100%; }  /* Calendar, tables */
```

### Page Layout Structure

```html
<!-- Standard page layout -->
<div class="min-h-screen bg-gray-50 dark:bg-dark-bg-primary">
  <!-- Sidebar (fixed) -->
  <aside class="fixed inset-y-0 left-0 w-64 bg-white dark:bg-dark-bg-secondary">
    <!-- Navigation -->
  </aside>

  <!-- Main content (with sidebar offset) -->
  <main class="ml-64">
    <!-- Page header -->
    <header class="sticky top-0 z-10 bg-white dark:bg-dark-bg-secondary border-b px-6 py-4">
      <h1 class="text-2xl font-bold">Page Title</h1>
    </header>

    <!-- Page content -->
    <div class="p-6 space-y-6">
      <!-- Content sections with consistent spacing -->
      <section class="bg-white dark:bg-dark-bg-secondary rounded-lg p-6">
        <!-- Section content -->
      </section>
    </div>
  </main>
</div>
```

---

## 🔗 Cross-References

Continue reading the complete UI Guidelines:

- **Next: [Part 2 - COMPONENTS →](./UI_GUIDELINES_COMPONENTS.md)**
  - Complete component library specifications
  - Buttons, Cards, Forms, Tables, Modals, Alerts, and more

- **Also See: [Part 3 - PATTERNS →](./UI_GUIDELINES_PATTERNS.md)**
  - Interaction patterns and form validation
  - Responsive design and accessibility requirements
  - Module-specific patterns and implementations

---

**Document Version:** 1.0.0
**Last Updated:** October 13, 2025
**Maintainer:** Development Team
**Review Cycle:** Update after any significant UI changes

---

*This is a living document. All team members are responsible for keeping it up to date.*

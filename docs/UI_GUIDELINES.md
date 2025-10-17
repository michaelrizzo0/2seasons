# UI GUIDELINES - T2 Seasons HVAC Business Management System

**Version:** 1.0.0  
**Last Updated:** October 13, 2025  
**Tech Stack:** Next.js 15.5.4 + React 19 + TypeScript + Tailwind CSS 4.1

---

## 📋 Table of Contents

1. [Design Philosophy & Principles](#design-philosophy--principles)
2. [Color System](#color-system)
3. [Typography Scale & Fonts](#typography-scale--fonts)
4. [Spacing & Layout Grid](#spacing--layout-grid)
5. [Component Library Specifications](#component-library-specifications)
6. [Interaction Patterns](#interaction-patterns)
7. [Form Validation Rules](#form-validation-rules)
8. [Responsive Design Breakpoints](#responsive-design-breakpoints)
9. [Animation & Transition Standards](#animation--transition-standards)
10. [Accessibility Requirements](#accessibility-requirements)
11. [Icon System](#icon-system)
12. [Module-Specific Patterns](#module-specific-patterns)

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

## 🧩 Component Library Specifications

### Buttons

#### Primary Button
```html
<!-- Primary action button -->
<button class="
  px-4 py-2 
  bg-primary-600 hover:bg-primary-700 
  text-white 
  rounded-lg 
  font-medium 
  transition-colors duration-200
  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
  disabled:opacity-50 disabled:cursor-not-allowed
">
  Primary Action
</button>
```

**Sizes:**
```html
<!-- Small -->
<button class="px-3 py-1.5 text-sm">Small</button>

<!-- Medium (default) -->
<button class="px-4 py-2 text-base">Medium</button>

<!-- Large -->
<button class="px-6 py-3 text-lg">Large</button>

<!-- Extra Large -->
<button class="px-8 py-4 text-xl">Extra Large</button>
```

#### Secondary Button
```html
<button class="
  px-4 py-2 
  bg-white dark:bg-dark-bg-secondary 
  border border-gray-300 dark:border-dark-border 
  text-gray-700 dark:text-dark-text-primary
  hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary
  rounded-lg 
  font-medium 
  transition-colors duration-200
  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
">
  Secondary Action
</button>
```

#### Destructive Button
```html
<button class="
  px-4 py-2 
  bg-red-600 hover:bg-red-700 
  text-white 
  rounded-lg 
  font-medium 
  transition-colors duration-200
  focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2
">
  Delete Item
</button>
```

#### Ghost Button
```html
<button class="
  px-4 py-2 
  text-gray-700 dark:text-dark-text-primary
  hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary
  rounded-lg 
  font-medium 
  transition-colors duration-200
  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
">
  Cancel
</button>
```

#### Icon Button
```html
<button class="
  p-2 
  text-gray-600 dark:text-dark-text-secondary
  hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary
  rounded-lg 
  transition-colors duration-200
  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
" aria-label="Settings">
  <svg class="w-5 h-5"><!-- icon --></svg>
</button>
```

#### Loading State
```html
<button class="px-4 py-2 bg-primary-600 text-white rounded-lg" disabled>
  <svg class="animate-spin h-5 w-5 inline mr-2" viewBox="0 0 24 24">
    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"/>
    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
  </svg>
  Loading...
</button>
```

### Cards

#### Basic Card
```html
<div class="
  bg-white dark:bg-dark-bg-secondary 
  rounded-lg 
  border border-gray-200 dark:border-dark-border
  shadow-sm
  p-6
">
  <h3 class="text-lg font-semibold mb-2">Card Title</h3>
  <p class="text-gray-600 dark:text-dark-text-secondary">Card content goes here.</p>
</div>
```

#### Card with Header and Footer
```html
<div class="bg-white dark:bg-dark-bg-secondary rounded-lg border shadow-sm overflow-hidden">
  <!-- Header -->
  <div class="px-6 py-4 border-b border-gray-200 dark:border-dark-border">
    <h3 class="text-lg font-semibold">Card Title</h3>
  </div>
  
  <!-- Body -->
  <div class="p-6">
    <p class="text-gray-600 dark:text-dark-text-secondary">Card content.</p>
  </div>
  
  <!-- Footer -->
  <div class="px-6 py-4 bg-gray-50 dark:bg-dark-bg-primary border-t">
    <button class="btn-primary">Action</button>
  </div>
</div>
```

#### Interactive Card (Clickable)
```html
<div class="
  bg-white dark:bg-dark-bg-secondary 
  rounded-lg 
  border border-gray-200 dark:border-dark-border
  shadow-sm
  p-6
  cursor-pointer
  transition-all duration-200
  hover:shadow-md
  hover:border-primary-300 dark:hover:border-primary-700
">
  <!-- Card content -->
</div>
```

### Form Inputs

#### Text Input
```html
<div class="space-y-2">
  <label for="email" class="block text-sm font-medium text-gray-700 dark:text-dark-text-primary">
    Email Address
  </label>
  <input 
    type="email" 
    id="email" 
    name="email"
    class="
      w-full
      px-4 py-2
      bg-white dark:bg-dark-bg-primary
      border border-gray-300 dark:border-dark-border
      rounded-lg
      text-gray-900 dark:text-dark-text-primary
      placeholder-gray-400 dark:placeholder-gray-600
      focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
      disabled:opacity-50 disabled:cursor-not-allowed
      transition-colors duration-200
    "
    placeholder="you@example.com"
  />
  <p class="text-sm text-gray-500 dark:text-dark-text-tertiary">
    We'll never share your email.
  </p>
</div>
```

#### Input with Error
```html
<div class="space-y-2">
  <label for="phone" class="block text-sm font-medium text-gray-700 dark:text-dark-text-primary">
    Phone Number
    <span class="text-red-500">*</span>
  </label>
  <input 
    type="tel" 
    id="phone" 
    class="
      w-full px-4 py-2
      bg-white dark:bg-dark-bg-primary
      border-2 border-red-500
      rounded-lg
      text-gray-900 dark:text-dark-text-primary
      focus:outline-none focus:ring-2 focus:ring-red-500
    "
    aria-invalid="true"
    aria-describedby="phone-error"
  />
  <p id="phone-error" class="text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
    <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
      <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
    </svg>
    Phone number is required
  </p>
</div>
```

#### Select Dropdown
```html
<div class="space-y-2">
  <label for="service-type" class="block text-sm font-medium text-gray-700 dark:text-dark-text-primary">
    Service Type
  </label>
  <select 
    id="service-type" 
    class="
      w-full
      px-4 py-2
      bg-white dark:bg-dark-bg-primary
      border border-gray-300 dark:border-dark-border
      rounded-lg
      text-gray-900 dark:text-dark-text-primary
      focus:outline-none focus:ring-2 focus:ring-primary-500
      cursor-pointer
    "
  >
    <option value="">Select service...</option>
    <option value="repair">Repair</option>
    <option value="maintenance">Maintenance</option>
    <option value="installation">Installation</option>
  </select>
</div>
```

#### Textarea
```html
<div class="space-y-2">
  <label for="notes" class="block text-sm font-medium text-gray-700 dark:text-dark-text-primary">
    Notes
  </label>
  <textarea 
    id="notes" 
    rows="4"
    class="
      w-full
      px-4 py-2
      bg-white dark:bg-dark-bg-primary
      border border-gray-300 dark:border-dark-border
      rounded-lg
      text-gray-900 dark:text-dark-text-primary
      placeholder-gray-400
      focus:outline-none focus:ring-2 focus:ring-primary-500
      resize-none
    "
    placeholder="Enter any additional notes..."
  ></textarea>
</div>
```

#### Checkbox
```html
<div class="flex items-start gap-3">
  <input 
    type="checkbox" 
    id="terms" 
    class="
      mt-1
      w-4 h-4
      text-primary-600
      bg-white dark:bg-dark-bg-primary
      border-gray-300 dark:border-dark-border
      rounded
      focus:ring-2 focus:ring-primary-500
      cursor-pointer
    "
  />
  <label for="terms" class="text-sm text-gray-700 dark:text-dark-text-primary cursor-pointer">
    I agree to the terms and conditions and privacy policy
  </label>
</div>
```

#### Radio Button Group
```html
<fieldset class="space-y-3">
  <legend class="text-sm font-medium text-gray-700 dark:text-dark-text-primary mb-3">
    Notification Preferences
  </legend>
  
  <div class="flex items-center gap-3">
    <input 
      type="radio" 
      id="notify-email" 
      name="notification"
      value="email"
      class="
        w-4 h-4
        text-primary-600
        border-gray-300 dark:border-dark-border
        focus:ring-2 focus:ring-primary-500
        cursor-pointer
      "
    />
    <label for="notify-email" class="text-sm text-gray-700 dark:text-dark-text-primary cursor-pointer">
      Email only
    </label>
  </div>
  
  <div class="flex items-center gap-3">
    <input type="radio" id="notify-sms" name="notification" value="sms" class="w-4 h-4 text-primary-600 border-gray-300 focus:ring-2 focus:ring-primary-500 cursor-pointer"/>
    <label for="notify-sms" class="text-sm text-gray-700 dark:text-dark-text-primary cursor-pointer">
      SMS only
    </label>
  </div>
  
  <div class="flex items-center gap-3">
    <input type="radio" id="notify-both" name="notification" value="both" class="w-4 h-4 text-primary-600 border-gray-300 focus:ring-2 focus:ring-primary-500 cursor-pointer"/>
    <label for="notify-both" class="text-sm text-gray-700 dark:text-dark-text-primary cursor-pointer">
      Both email and SMS
    </label>
  </div>
</fieldset>
```

#### Toggle Switch
```html
<div class="flex items-center justify-between">
  <label for="notifications" class="text-sm font-medium text-gray-700 dark:text-dark-text-primary">
    Push Notifications
  </label>
  <button 
    type="button"
    role="switch"
    aria-checked="true"
    id="notifications"
    class="
      relative inline-flex h-6 w-11
      items-center rounded-full
      bg-primary-600
      transition-colors duration-200
      focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
    "
  >
    <span class="
      inline-block h-4 w-4
      transform rounded-full
      bg-white
      transition-transform duration-200
      translate-x-6
    "></span>
  </button>
</div>
```

### Badges

#### Status Badge
```html
<!-- Success -->
<span class="
  inline-flex items-center gap-1
  px-2.5 py-1
  rounded-full
  text-xs font-medium
  bg-green-100 dark:bg-green-900/20
  text-green-700 dark:text-green-400
  border border-green-300 dark:border-green-700
">
  <span class="w-1.5 h-1.5 rounded-full bg-green-500"></span>
  Completed
</span>

<!-- Warning -->
<span class="
  inline-flex items-center gap-1
  px-2.5 py-1
  rounded-full
  text-xs font-medium
  bg-yellow-100 dark:bg-yellow-900/20
  text-yellow-700 dark:text-yellow-400
  border border-yellow-300 dark:border-yellow-700
">
  <span class="w-1.5 h-1.5 rounded-full bg-yellow-500"></span>
  In Progress
</span>

<!-- Error -->
<span class="
  inline-flex items-center gap-1
  px-2.5 py-1
  rounded-full
  text-xs font-medium
  bg-red-100 dark:bg-red-900/20
  text-red-700 dark:text-red-400
  border border-red-300 dark:border-red-700
">
  <span class="w-1.5 h-1.5 rounded-full bg-red-500"></span>
  Overdue
</span>

<!-- Info -->
<span class="
  inline-flex items-center gap-1
  px-2.5 py-1
  rounded-full
  text-xs font-medium
  bg-blue-100 dark:bg-blue-900/20
  text-blue-700 dark:text-blue-400
  border border-blue-300 dark:border-blue-700
">
  <span class="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
  Scheduled
</span>
```

#### Count Badge
```html
<button class="relative p-2">
  <svg class="w-6 h-6"><!-- Bell icon --></svg>
  <span class="
    absolute -top-1 -right-1
    flex items-center justify-center
    w-5 h-5
    text-xs font-bold
    text-white
    bg-red-600
    rounded-full
    border-2 border-white dark:border-dark-bg-secondary
  ">
    3
  </span>
</button>
```

### Tables

#### Standard Data Table
```html
<div class="overflow-x-auto rounded-lg border border-gray-200 dark:border-dark-border">
  <table class="w-full">
    <!-- Header -->
    <thead class="bg-gray-50 dark:bg-dark-bg-tertiary">
      <tr>
        <th class="
          px-6 py-3
          text-left text-xs font-medium
          text-gray-500 dark:text-dark-text-tertiary
          uppercase tracking-wider
        ">
          Customer
        </th>
        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
          Service
        </th>
        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
          Status
        </th>
        <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
          Actions
        </th>
      </tr>
    </thead>
    
    <!-- Body -->
    <tbody class="bg-white dark:bg-dark-bg-secondary divide-y divide-gray-200 dark:divide-dark-border">
      <tr class="hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors">
        <td class="px-6 py-4 whitespace-nowrap">
          <div class="text-sm font-medium text-gray-900 dark:text-dark-text-primary">
            John Doe
          </div>
          <div class="text-sm text-gray-500 dark:text-dark-text-tertiary">
            john@example.com
          </div>
        </td>
        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-dark-text-secondary">
          AC Repair
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
          <!-- Status badge -->
          <span class="badge-success">Completed</span>
        </td>
        <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
          <button class="text-primary-600 hover:text-primary-900 mr-3">Edit</button>
          <button class="text-red-600 hover:text-red-900">Delete</button>
        </td>
      </tr>
    </tbody>
  </table>
</div>

<!-- Pagination -->
<div class="flex items-center justify-between px-6 py-4 bg-white dark:bg-dark-bg-secondary border-t">
  <div class="text-sm text-gray-700 dark:text-dark-text-secondary">
    Showing <span class="font-medium">1</span> to <span class="font-medium">10</span> of{' '}
    <span class="font-medium">97</span> results
  </div>
  <div class="flex gap-2">
    <button class="btn-secondary" disabled>Previous</button>
    <button class="btn-primary">Next</button>
  </div>
</div>
```

### Modals

#### Standard Modal
```html
<!-- Backdrop -->
<div class="
  fixed inset-0 z-50
  bg-black/50
  flex items-center justify-center
  p-4
  animate-fadeIn
">
  <!-- Modal -->
  <div class="
    bg-white dark:bg-dark-bg-secondary
    rounded-lg
    shadow-xl
    max-w-md w-full
    max-h-[90vh]
    overflow-hidden
    animate-slideUp
  ">
    <!-- Header -->
    <div class="
      flex items-center justify-between
      px-6 py-4
      border-b border-gray-200 dark:border-dark-border
    ">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-dark-text-primary">
        Modal Title
      </h3>
      <button 
        class="
          p-1 rounded-lg
          text-gray-400 hover:text-gray-600
          hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary
          transition-colors
        "
        aria-label="Close modal"
      >
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
        </svg>
      </button>
    </div>
    
    <!-- Body -->
    <div class="px-6 py-4 overflow-y-auto">
      <p class="text-gray-600 dark:text-dark-text-secondary">
        Modal content goes here. This can be any content including forms, lists, or other components.
      </p>
    </div>
    
    <!-- Footer -->
    <div class="
      flex items-center justify-end gap-3
      px-6 py-4
      bg-gray-50 dark:bg-dark-bg-primary
      border-t border-gray-200 dark:border-dark-border
    ">
      <button class="btn-secondary">Cancel</button>
      <button class="btn-primary">Confirm</button>
    </div>
  </div>
</div>
```

#### Confirmation Dialog (Destructive)
```html
<div class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
  <div class="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-xl max-w-md w-full">
    <!-- Icon -->
    <div class="px-6 pt-6 pb-4">
      <div class="
        w-12 h-12 
        mx-auto
        rounded-full
        bg-red-100 dark:bg-red-900/20
        flex items-center justify-center
      ">
        <svg class="w-6 h-6 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
        </svg>
      </div>
    </div>
    
    <!-- Content -->
    <div class="px-6 pb-4 text-center">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-dark-text-primary mb-2">
        Delete Customer
      </h3>
      <p class="text-sm text-gray-600 dark:text-dark-text-secondary">
        Are you sure you want to delete this customer? This action cannot be undone and will remove all associated data.
      </p>
    </div>
    
    <!-- Actions -->
    <div class="px-6 pb-6 flex gap-3">
      <button class="btn-secondary flex-1">Cancel</button>
      <button class="
        flex-1
        px-4 py-2
        bg-red-600 hover:bg-red-700
        text-white
        rounded-lg
        font-medium
        transition-colors
      ">
        Delete
      </button>
    </div>
  </div>
</div>
```

### Alerts & Toasts

#### Alert Variants
```html
<!-- Success Alert -->
<div class="
  p-4 rounded-lg
  bg-green-50 dark:bg-green-900/20
  border border-green-200 dark:border-green-800
  flex items-start gap-3
">
  <svg class="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
  </svg>
  <div class="flex-1">
    <h4 class="font-semibold text-green-800 dark:text-green-300 mb-1">
      Success!
    </h4>
    <p class="text-sm text-green-700 dark:text-green-400">
      Your booking has been confirmed successfully.
    </p>
  </div>
  <button class="text-green-600 hover:text-green-800 dark:text-green-400" aria-label="Dismiss">
    <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
      <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
    </svg>
  </button>
</div>

<!-- Error Alert -->
<div class="
  p-4 rounded-lg
  bg-red-50 dark:bg-red-900/20
  border border-red-200 dark:border-red-800
  flex items-start gap-3
">
  <svg class="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/>
  </svg>
  <div class="flex-1">
    <h4 class="font-semibold text-red-800 dark:text-red-300 mb-1">
      Error
    </h4>
    <p class="text-sm text-red-700 dark:text-red-400">
      Unable to process payment. Please try again.
    </p>
  </div>
</div>

<!-- Warning Alert -->
<div class="
  p-4 rounded-lg
  bg-yellow-50 dark:bg-yellow-900/20
  border border-yellow-200 dark:border-yellow-800
  flex items-start gap-3
">
  <svg class="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
    <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
  </svg>
  <div class="flex-1">
    <h4 class="font-semibold text-yellow-800 dark:text-yellow-300 mb-1">
      Warning
    </h4>
    <p class="text-sm text-yellow-700 dark:text-yellow-400">
      This action will affect multiple bookings.
    </p>
  </div>
</div>

<!-- Info Alert -->
<div class="
  p-4 rounded-lg
  bg-blue-50 dark:bg-blue-900/20
  border border-blue-200 dark:border-blue-800
  flex items-start gap-3
">
  <svg class="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
    <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/>
  </svg>
  <div class="flex-1">
    <h4 class="font-semibold text-blue-800 dark:text-blue-300 mb-1">
      Information
    </h4>
    <p class="text-sm text-blue-700 dark:text-blue-400">
      Your warranty expires in 30 days.
    </p>
  </div>
</div>
```

#### Toast Notification
```html
<!-- Toast container (fixed to viewport) -->
<div class="fixed top-4 right-4 z-50 max-w-sm w-full">
  <div class="
    bg-white dark:bg-dark-bg-secondary
    rounded-lg
    shadow-lg
    border border-gray-200 dark:border-dark-border
    p-4
    flex items-start gap-3
    animate-slideInRight
  ">
    <div class="
      w-10 h-10
      rounded-full
      bg-green-100 dark:bg-green-900/20
      flex items-center justify-center
      flex-shrink-0
    ">
      <svg class="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
      </svg>
    </div>
    <div class="flex-1 min-w-0">
      <p class="text-sm font-medium text-gray-900 dark:text-dark-text-primary">
        Booking Created
      </p>
      <p class="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
        Confirmation sent to customer
      </p>
    </div>
    <button class="text-gray-400 hover:text-gray-600 flex-shrink-0">
      <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
      </svg>
    </button>
  </div>
</div>
```

### Loading States

#### Spinner
```html
<!-- Small spinner -->
<svg class="animate-spin h-5 w-5 text-primary-600" viewBox="0 0 24 24">
  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"/>
  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
</svg>

<!-- Large spinner -->
<svg class="animate-spin h-12 w-12 text-primary-600" viewBox="0 0 24 24">
  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"/>
  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
</svg>
```

#### Skeleton Loader
```html
<!-- Card skeleton -->
<div class="bg-white dark:bg-dark-bg-secondary rounded-lg border p-6 space-y-4">
  <!-- Title skeleton -->
  <div class="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4 animate-pulse"></div>
  
  <!-- Text skeletons -->
  <div class="space-y-2">
    <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full animate-pulse"></div>
    <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6 animate-pulse"></div>
    <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-4/6 animate-pulse"></div>
  </div>
  
  <!-- Button skeleton -->
  <div class="h-10 bg-gray-200 dark:bg-gray-700 rounded w-32 animate-pulse"></div>
</div>

<!-- Table row skeleton -->
<tr class="animate-pulse">
  <td class="px-6 py-4">
    <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
  </td>
  <td class="px-6 py-4">
    <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
  </td>
  <td class="px-6 py-4">
    <div class="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-20"></div>
  </td>
</tr>
```

#### Progress Bar
```html
<div class="space-y-2">
  <div class="flex justify-between text-sm">
    <span class="text-gray-700 dark:text-dark-text-primary">Uploading...</span>
    <span class="text-gray-500 dark:text-dark-text-tertiary">67%</span>
  </div>
  <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
    <div 
      class="bg-primary-600 h-full rounded-full transition-all duration-300"
      style="width: 67%"
    ></div>
  </div>
</div>
```

### Empty States

```html
<div class="text-center py-12">
  <!-- Icon -->
  <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
  </svg>
  
  <!-- Heading -->
  <h3 class="mt-4 text-lg font-semibold text-gray-900 dark:text-dark-text-primary">
    No customers yet
  </h3>
  
  <!-- Description -->
  <p class="mt-2 text-sm text-gray-600 dark:text-dark-text-secondary max-w-sm mx-auto">
    Get started by creating a new customer profile or importing from a CSV file.
  </p>
  
  <!-- Action -->
  <div class="mt-6">
    <button class="btn-primary">
      <svg class="w-5 h-5 mr-2 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
      </svg>
      Add Customer
    </button>
  </div>
</div>
```

---

## 🖱️ Interaction Patterns

### Hover States

**Standard hover pattern:**
```css
.interactive-element {
  transition: all 200ms ease-in-out;
}

/* Buttons */
.btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
}

/* Cards */
.card-interactive:hover {
  border-color: var(--primary-300);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* Links */
.link:hover {
  color: var(--primary-700);
  text-decoration: underline;
}

/* Icons */
.icon-button:hover {
  background-color: var(--gray-100);
  transform: scale(1.05);
}
```

### Focus States

**Keyboard navigation focus rings:**
```css
/* All interactive elements */
.interactive:focus {
  outline: none;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.5);
  /* ring-2 ring-primary-500 ring-offset-2 */
}

/* Buttons */
button:focus-visible {
  outline: 2px solid var(--primary-500);
  outline-offset: 2px;
}

/* Inputs */
input:focus,
select:focus,
textarea:focus {
  border-color: var(--primary-500);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

/* Skip to content (accessibility) */
.skip-to-content:focus {
  position: fixed;
  top: 10px;
  left: 10px;
  z-index: 9999;
  padding: 12px 16px;
  background: var(--primary-600);
  color: white;
  border-radius: 6px;
}
```

### Active States

**Click/press feedback:**
```css
/* Buttons */
.btn:active {
  transform: translateY(0);
  box-shadow: none;
}

/* Toggle switches */
.switch:active .switch-thumb {
  width: 1.25rem; /* Expand thumb slightly */
}

/* Links */
.link:active {
  color: var(--primary-800);
}
```

### Disabled States

```css
/* Disabled elements */
.disabled,
[disabled] {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

/* Buttons */
button:disabled {
  background-color: var(--gray-300);
  color: var(--gray-500);
}

/* Inputs */
input:disabled,
select:disabled,
textarea:disabled {
  background-color: var(--gray-100);
  color: var(--gray-500);
  cursor: not-allowed;
}
```

### Drag & Drop

**Calendar drag-and-drop pattern:**
```typescript
// Visual feedback during drag
.dragging {
  opacity: 0.5;
  cursor: grabbing;
}

.drop-zone {
  border: 2px dashed var(--primary-400);
  background-color: rgba(59, 130, 246, 0.05);
}

.drop-zone-active {
  border-color: var(--primary-600);
  background-color: rgba(59, 130, 246, 0.1);
}
```

**Sidebar reorder drag handles:**
```html
<div class="nav-item group cursor-grab active:cursor-grabbing">
  <!-- Drag handle (visible on hover) -->
  <div class="drag-handle opacity-0 group-hover:opacity-100 transition-opacity">
    <svg class="w-5 h-5 text-gray-400">
      <!-- Grip dots icon -->
    </svg>
  </div>
  <!-- Nav item content -->
</div>
```

### Click/Tap Interactions

**Minimum touch target size:**
```css
/* Apple HIG & Material Design recommendation */
.touch-target {
  min-width: 44px;
  min-height: 44px;
}

/* Mobile-specific (use @media) */
@media (max-width: 768px) {
  .interactive {
    min-height: 48px; /* Slightly larger on mobile */
  }
}
```

**Ripple effect (optional, Material Design style):**
```css
.ripple {
  position: relative;
  overflow: hidden;
}

.ripple::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.5);
  transform: translate(-50%, -50%);
  transition: width 0.6s, height 0.6s;
}

.ripple:active::after {
  width: 300px;
  height: 300px;
}
```

---

## ✅ Form Validation Rules

### Real-time Validation

**Validation triggers:**
- `onBlur` - Validate when user leaves field (primary)
- `onChange` - Show success after first blur (secondary)
- `onSubmit` - Final validation before submission

### Validation States

```typescript
const VALIDATION_STATES = {
  idle: {
    borderColor: 'border-gray-300 dark:border-dark-border',
    icon: null
  },
  valid: {
    borderColor: 'border-green-500',
    icon: '<CheckIcon class="text-green-500" />',
    message: 'Looks good!'
  },
  invalid: {
    borderColor: 'border-red-500',
    icon: '<ExclamationIcon class="text-red-500" />',
    message: 'Please fix this field'
  },
  loading: {
    borderColor: 'border-blue-500',
    icon: '<Spinner />',
    message: 'Checking...'
  }
};
```

### Field-Specific Validation Rules

#### Email
```typescript
const EMAIL_VALIDATION = {
  required: true,
  pattern: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
  messages: {
    required: 'Email address is required',
    pattern: 'Please enter a valid email address'
  }
};
```

#### Phone Number
```typescript
const PHONE_VALIDATION = {
  required: true,
  pattern: /^\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})$/,
  format: '(555) 555-5555',
  messages: {
    required: 'Phone number is required',
    pattern: 'Please enter a valid 10-digit phone number'
  }
};
```

#### ZIP Code (Service Areas)
```typescript
const ZIP_VALIDATION = {
  required: true,
  pattern: /^\d{5}(-\d{4})?$/,
  additionalCheck: 'Must be in approved service area',
  messages: {
    required: 'ZIP code is required',
    pattern: 'Please enter a valid 5-digit ZIP code',
    notInServiceArea: 'Sorry, we don\'t service this area yet'
  }
};
```

#### Password
```typescript
const PASSWORD_VALIDATION = {
  minLength: 12,
  required: true,
  pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
  requirements: [
    'At least 12 characters',
    'One uppercase letter',
    'One lowercase letter',
    'One number',
    'One special character (@$!%*?&)'
  ],
  messages: {
    required: 'Password is required',
    weak: 'Password does not meet requirements'
  }
};
```

#### Currency/Price
```typescript
const CURRENCY_VALIDATION = {
  required: true,
  min: 0,
  max: 999999.99,
  pattern: /^\d+(\.\d{0,2})?$/,
  format: '$1,234.56',
  messages: {
    required: 'Price is required',
    min: 'Price must be positive',
    max: 'Price exceeds maximum',
    pattern: 'Please enter a valid dollar amount'
  }
};
```

#### Date
```typescript
const DATE_VALIDATION = {
  required: true,
  minDate: new Date(), // Today
  maxDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
  excludeDates: [], // Holidays, closed dates
  messages: {
    required: 'Please select a date',
    past: 'Date cannot be in the past',
    tooFarFuture: 'Date must be within 90 days',
    unavailable: 'This date is not available'
  }
};
```

### Error Message Display

```html
<!-- Inline error (preferred) -->
<div class="space-y-2">
  <label for="email">Email</label>
  <input 
    id="email" 
    type="email" 
    class="border-red-500"
    aria-invalid="true"
    aria-describedby="email-error"
  />
  <p id="email-error" class="text-sm text-red-600 flex items-center gap-1">
    <ExclamationCircleIcon class="w-4 h-4" />
    Please enter a valid email address
  </p>
</div>

<!-- Multiple errors -->
<div class="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-lg">
  <h4 class="font-semibold text-red-800 mb-2">Please fix the following errors:</h4>
  <ul class="space-y-1 text-sm text-red-700">
    <li>• Email address is required</li>
    <li>• Phone number must be 10 digits</li>
    <li>• Password must be at least 12 characters</li>
  </ul>
</div>
```

### Success Feedback

```html
<div class="space-y-2">
  <label for="email">Email</label>
  <div class="relative">
    <input 
      id="email" 
      type="email" 
      class="border-green-500 pr-10"
      value="user@example.com"
    />
    <div class="absolute inset-y-0 right-0 flex items-center pr-3">
      <svg class="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
      </svg>
    </div>
  </div>
</div>
```

---

## 📱 Responsive Design Breakpoints

### Breakpoint System

```typescript
const BREAKPOINTS = {
  xs: '0px',        // Extra small devices (portrait phones)
  sm: '640px',      // Small devices (landscape phones)
  md: '768px',      // Medium devices (tablets)
  lg: '1024px',     // Large devices (desktops)
  xl: '1280px',     // Extra large devices (large desktops)
  '2xl': '1536px'   // 2X Extra large devices (larger desktops)
};
```

### Mobile-First Approach

```css
/* Default styles (mobile) */
.container {
  padding: 1rem;
}

/* Tablet and up */
@media (min-width: 768px) {
  .container {
    padding: 1.5rem;
  }
}

/* Desktop and up */
@media (min-width: 1024px) {
  .container {
    padding: 2rem;
  }
}
```

### Component Responsive Patterns

#### Sidebar Navigation
```typescript
const SIDEBAR_RESPONSIVE = {
  mobile: {
    // Hidden by default, overlay when opened
    position: 'fixed',
    transform: 'translateX(-100%)', // Off-screen
    width: '100%',
    maxWidth: '320px',
    overlay: true
  },
  tablet: {
    // Same as mobile
    position: 'fixed',
    width: '256px'
  },
  desktop: {
    // Always visible, pushes content
    position: 'fixed',
    width: '256px',
    overlay: false
  }
};
```

#### Tables
```html
<!-- Desktop: Standard table -->
<table class="hidden md:table">
  <!-- Full table -->
</table>

<!-- Mobile: Card list -->
<div class="md:hidden space-y-4">
  <div class="bg-white rounded-lg border p-4">
    <div class="flex justify-between mb-2">
      <span class="font-semibold">John Doe</span>
      <span class="badge-success">Completed</span>
    </div>
    <div class="text-sm text-gray-600 space-y-1">
      <div>Service: AC Repair</div>
      <div>Date: June 15, 2025</div>
    </div>
  </div>
</div>
```

#### Calendar Views
```typescript
const CALENDAR_RESPONSIVE = {
  mobile: {
    defaultView: 'dayGridDay',    // Single day view
    headerToolbar: {
      left: 'prev,next',
      center: 'title',
      right: 'today'
    }
  },
  tablet: {
    defaultView: 'timeGridWeek',  // Week view
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    }
  },
  desktop: {
    defaultView: 'dayGridMonth',  // Month view
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay,techDailyView'
    }
  }
};
```

#### Modal Sizing
```css
/* Mobile: Full screen */
@media (max-width: 768px) {
  .modal {
    width: 100%;
    height: 100%;
    border-radius: 0;
  }
}

/* Tablet and up: Centered with max-width */
@media (min-width: 768px) {
  .modal {
    max-width: 600px;
    border-radius: 0.5rem;
  }
}
```

### Touch-Friendly Adjustments

```css
/* Larger touch targets on mobile */
@media (max-width: 768px) {
  button,
  a,
  input,
  select {
    min-height: 48px;
  }
  
  /* Larger padding for form fields */
  input,
  select,
  textarea {
    padding: 12px 16px;
    font-size: 16px; /* Prevent zoom on iOS */
  }
  
  /* Spacing between interactive elements */
  .action-buttons > * {
    margin: 8px;
  }
}
```

---

## 🎬 Animation & Transition Standards

### Timing Functions

```typescript
const TIMING = {
  instant: '0ms',
  fast: '100ms',      // Quick feedback (hover)
  normal: '200ms',    // Standard transitions (most UI)
  slow: '300ms',      // Deliberate animations (modals)
  slower: '500ms',    // Attention-grabbing (toasts)
};

const EASING = {
  linear: 'linear',
  easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
  easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
  easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',  // Default
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)', // Bounce effect
};
```

### Standard Transitions

```css
/* All interactive elements */
.transition-standard {
  transition: all 200ms cubic-bezier(0.4, 0, 0.2, 1);
}

/* Colors only (more performant) */
.transition-colors {
  transition: background-color 200ms, border-color 200ms, color 200ms;
}

/* Opacity */
.transition-opacity {
  transition: opacity 200ms;
}

/* Transform (most performant) */
.transition-transform {
  transition: transform 200ms cubic-bezier(0.4, 0, 0.2, 1);
}
```

### Common Animations

#### Fade In
```css
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.animate-fadeIn {
  animation: fadeIn 200ms ease-out;
}
```

#### Slide Up (Modal entrance)
```css
@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-slideUp {
  animation: slideUp 300ms cubic-bezier(0.4, 0, 0.2, 1);
}
```

#### Slide In From Right (Toast)
```css
@keyframes slideInRight {
  from {
    opacity: 0;
    transform: translateX(100%);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.animate-slideInRight {
  animation: slideInRight 300ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
```

#### Spin (Loading spinner)
```css
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
```

#### Pulse (Attention grabber)
```css
@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.animate-pulse {
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
```

#### Bounce (Notification badge)
```css
@keyframes bounce {
  0%, 100% {
    transform: translateY(-25%);
    animation-timing-function: cubic-bezier(0.8, 0, 1, 1);
  }
  50% {
    transform: translateY(0);
    animation-timing-function: cubic-bezier(0, 0, 0.2, 1);
  }
}

.animate-bounce {
  animation: bounce 1s infinite;
}
```

### Sidebar Reorder Animation

**Drag-and-drop smooth reordering (Apple-inspired):**
```typescript
const SIDEBAR_ANIMATION = {
  duration: 200,
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
  
  // During drag
  dragging: {
    opacity: 0.5,
    cursor: 'grabbing',
    transform: 'scale(1.02)'
  },
  
  // While reordering
  reorder: {
    transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)'
  }
};
```

### Calendar Event Animations

```css
/* Event appears on drop */
.fc-event {
  transition: all 200ms ease-out;
}

.fc-event-dragging {
  opacity: 0.6;
  cursor: grabbing;
}

/* Hover effect on events */
.fc-event:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  z-index: 10;
}
```

### Page Transitions

```typescript
// Next.js page transition pattern
const PAGE_TRANSITION = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.2, ease: [0.4, 0, 0.2, 1] }
};
```

### Performance Guidelines

**DO:**
- Animate `opacity` and `transform` (GPU-accelerated)
- Use `will-change` sparingly for complex animations
- Limit animations to 60fps
- Use `transform: translate3d()` for smoother animations

**DON'T:**
- Animate `width`, `height`, `top`, `left` (causes layout reflow)
- Chain too many animations
- Animate large images without optimization
- Use animations longer than 500ms (feels sluggish)

```css
/* Good - GPU accelerated */
.element {
  transform: translateX(100px);
  opacity: 0.5;
}

/* Bad - Causes reflow */
.element {
  left: 100px;
  width: 200px;
}
```

---

## ♿ Accessibility Requirements

### WCAG 2.2 Level AA Compliance

#### Color Contrast

**Text contrast ratios:**
```typescript
const CONTRAST_RATIOS = {
  normalText: {
    minimum: 4.5,  // AA standard
    enhanced: 7     // AAA standard (aim for this)
  },
  largeText: {
    // 18pt+ or 14pt+ bold
    minimum: 3,
    enhanced: 4.5
  }
};
```

**Verified color combinations:**
```css
/* Light theme - All pass WCAG AA */
--text-on-white: #1f2937;        /* Gray-800: 12:1 ratio ✓ */
--text-secondary-on-white: #4b5563; /* Gray-600: 7:1 ratio ✓ */
--primary-on-white: #1d4ed8;     /* Blue-700: 8:1 ratio ✓ */
--success-on-white: #15803d;     /* Green-700: 6.5:1 ratio ✓ */
--error-on-white: #b91c1c;       /* Red-700: 7:1 ratio ✓ */

/* Dark theme - All pass WCAG AA */
--text-on-dark: #f1f5f9;         /* Slate-100: 15:1 ratio ✓ */
--text-secondary-on-dark: #cbd5e1; /* Slate-300: 11:1 ratio ✓ */
--primary-on-dark: #60a5fa;      /* Blue-400: 8:1 ratio ✓ */
```

#### Keyboard Navigation

**Tab order requirements:**
```html
<!-- All interactive elements must be keyboard accessible -->
<button tabindex="0">Clickable</button>
<a href="#" tabindex="0">Link</a>

<!-- Skip navigation for screen readers -->
<a href="#main-content" class="skip-to-content">
  Skip to main content
</a>

<!-- Proper tabindex usage -->
<div role="button" tabindex="0" onKeyPress={handleKeyPress}>
  <!-- Must handle Enter and Space keys -->
</div>
```

**Keyboard shortcuts:**
```typescript
const KEYBOARD_SHORTCUTS = {
  globalSearch: {
    keys: ['Meta+K', 'Ctrl+K'],
    action: 'Open search/command palette',
    description: 'Quick search across all data'
  },
  escape: {
    keys: ['Escape'],
    action: 'Close modal/dialog',
    description: 'Cancel current action'
  },
  arrowKeys: {
    keys: ['ArrowUp', 'ArrowDown'],
    action: 'Navigate list items',
    description: 'Move through search results'
  },
  enter: {
    keys: ['Enter'],
    action: 'Select/confirm',
    description: 'Activate selected item'
  }
};
```

#### ARIA Labels

**Required ARIA attributes:**
```html
<!-- Buttons with icons only -->
<button aria-label="Close modal">
  <XIcon />
</button>

<!-- Form inputs -->
<label for="email" id="email-label">Email Address</label>
<input 
  id="email" 
  type="email"
  aria-labelledby="email-label"
  aria-required="true"
  aria-invalid="false"
  aria-describedby="email-help"
/>
<span id="email-help">We'll never share your email</span>

<!-- Error messages -->
<input 
  aria-invalid="true"
  aria-describedby="email-error"
/>
<span id="email-error" role="alert">
  Please enter a valid email
</span>

<!-- Loading states -->
<button aria-busy="true">
  <Spinner aria-hidden="true" />
  Loading...
</button>

<!-- Expandable sections -->
<button 
  aria-expanded="false"
  aria-controls="accordion-content"
>
  Show Details
</button>
<div id="accordion-content" hidden>
  <!-- Content -->
</div>

<!-- Live regions (for dynamic updates) -->
<div role="status" aria-live="polite" aria-atomic="true">
  <!-- Announcements appear here -->
  Booking created successfully
</div>
```

#### Semantic HTML

**Use proper HTML elements:**
```html
<!-- ✓ GOOD -->
<nav>
  <ul>
    <li><a href="/dashboard">Dashboard</a></li>
  </ul>
</nav>

<main>
  <article>
    <header>
      <h1>Page Title</h1>
    </header>
    <section>
      <h2>Section Title</h2>
      <p>Content...</p>
    </section>
  </article>
</main>

<!-- ✗ BAD -->
<div class="nav">
  <div class="link" onClick={navigate}>Dashboard</div>
</div>

<div class="main">
  <div class="title">Page Title</div>
  <div>Content...</div>
</div>
```

#### Focus Management

**Modal focus trapping:**
```typescript
// When modal opens:
// 1. Save current focus
const previousFocus = document.activeElement;

// 2. Set focus to modal
modalElement.focus();

// 3. Trap focus within modal
const focusableElements = modal.querySelectorAll(
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
);
const firstElement = focusableElements[0];
const lastElement = focusableElements[focusableElements.length - 1];

// Handle Tab key to loop focus
modal.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    if (e.shiftKey && document.activeElement === firstElement) {
      e.preventDefault();
      lastElement.focus();
    } else if (!e.shiftKey && document.activeElement === lastElement) {
      e.preventDefault();
      firstElement.focus();
    }
  }
});

// When modal closes:
// 4. Restore focus to previous element
previousFocus.focus();
```

#### Screen Reader Announcements

```html
<!-- Visually hidden but read by screen readers -->
<span class="sr-only">
  You have 3 new notifications
</span>

<!-- Hide decorative elements from screen readers -->
<svg aria-hidden="true">
  <!-- Decorative icon -->
</svg>

<!-- Announcement for dynamic content -->
<div role="alert" aria-live="assertive">
  Error: Payment failed. Please try again.
</div>

<div role="status" aria-live="polite">
  Booking saved successfully.
</div>
```

#### Alternative Text

```html
<!-- Images -->
<img 
  src="technician.jpg" 
  alt="HVAC technician inspecting air conditioning unit"
/>

<!-- Decorative images (no alt needed) -->
<img src="divider.svg" alt="" role="presentation" />

<!-- Icon buttons -->
<button aria-label="Delete booking">
  <TrashIcon aria-hidden="true" />
</button>

<!-- Complex images (charts, diagrams) -->
<img 
  src="revenue-chart.png" 
  alt="Revenue trend chart showing 15% increase from Q3 to Q4"
  aria-describedby="chart-details"
/>
<div id="chart-details" class="sr-only">
  Detailed chart data: Q3 revenue was $125,000, Q4 revenue was $143,750, 
  representing a 15% increase.
</div>
```

#### Form Accessibility

```html
<form>
  <!-- Required field indicator -->
  <label for="name">
    Name
    <span aria-label="required">*</span>
  </label>
  <input 
    id="name" 
    type="text" 
    required
    aria-required="true"
  />
  
  <!-- Fieldset for related inputs -->
  <fieldset>
    <legend>Notification Preferences</legend>
    <label>
      <input type="checkbox" name="email" />
      Email notifications
    </label>
    <label>
      <input type="checkbox" name="sms" />
      SMS notifications
    </label>
  </fieldset>
  
  <!-- Error summary at top of form -->
  <div role="alert" class="error-summary">
    <h2>Please fix the following errors:</h2>
    <ul>
      <li><a href="#email">Email address is invalid</a></li>
      <li><a href="#phone">Phone number is required</a></li>
    </ul>
  </div>
</form>
```

#### Motion & Animation

**Respect `prefers-reduced-motion`:**
```css
/* Regular animations */
.element {
  transition: transform 300ms ease-out;
}

/* Disable animations for users who prefer reduced motion */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

```typescript
// JavaScript check
const prefersReducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches;

if (!prefersReducedMotion) {
  // Show animations
}
```

---

## 🎯 Icon System

### Icon Library

**Using Heroicons (default):**
```typescript
// Import from @heroicons/react
import { 
  HomeIcon,
  CalendarIcon,
  UserGroupIcon,
  CogIcon,
  BellIcon,
  SearchIcon,
  XIcon,
  CheckIcon,
  ExclamationIcon
} from '@heroicons/react/outline';

// Solid variants for active states
import {
  HomeIcon as HomeIconSolid,
  CalendarIcon as CalendarIconSolid
} from '@heroicons/react/solid';
```

### Icon Sizes

```typescript
const ICON_SIZES = {
  xs: 'w-3 h-3',    // 12px - Inline with small text
  sm: 'w-4 h-4',    // 16px - Inline with body text, badges
  md: 'w-5 h-5',    // 20px - Standard buttons, nav items
  lg: 'w-6 h-6',    // 24px - Large buttons, headers
  xl: 'w-8 h-8',    // 32px - Feature icons
  '2xl': 'w-12 h-12' // 48px - Empty states, hero sections
};
```

### Icon Usage Guidelines

```html
<!-- In buttons -->
<button class="btn-primary">
  <PlusIcon class="w-5 h-5 mr-2" />
  Add Customer
</button>

<!-- Icon-only button -->
<button class="p-2" aria-label="Settings">
  <CogIcon class="w-5 h-5" />
</button>

<!-- In navigation -->
<a href="/dashboard" class="nav-item">
  <HomeIcon class="w-5 h-5" />
  <span>Dashboard</span>
</a>

<!-- Status indicator -->
<div class="flex items-center gap-2">
  <CheckCircleIcon class="w-5 h-5 text-green-500" />
  <span>Completed</span>
</div>

<!-- Loading state -->
<div class="flex items-center gap-2">
  <RefreshIcon class="w-5 h-5 animate-spin" />
  <span>Loading...</span>
</div>
```

### Custom SVG Icons

**When using custom SVGs:**
```html
<svg 
  class="w-5 h-5"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="..." />
</svg>
```

### Common Icon Mappings

```typescript
const ICON_MAP = {
  // Navigation
  dashboard: HomeIcon,
  calendar: CalendarIcon,
  clients: UserGroupIcon,
  equipment: CubeIcon,
  suppliers: TruckIcon,
  employees: UserGroupIcon,
  financials: CurrencyDollarIcon,
  settings: CogIcon,
  
  // Actions
  add: PlusIcon,
  edit: PencilIcon,
  delete: TrashIcon,
  save: CheckIcon,
  cancel: XIcon,
  search: SearchIcon,
  filter: FilterIcon,
  download: DownloadIcon,
  upload: UploadIcon,
  print: PrinterIcon,
  
  // Status
  success: CheckCircleIcon,
  error: XCircleIcon,
  warning: ExclamationIcon,
  info: InformationCircleIcon,
  
  // Communication
  email: MailIcon,
  phone: PhoneIcon,
  message: ChatIcon,
  notification: BellIcon,
  
  // Other
  loading: RefreshIcon,
  more: DotsVerticalIcon,
  external: ExternalLinkIcon,
  chevronDown: ChevronDownIcon,
  chevronRight: ChevronRightIcon
};
```

---

## 🏢 Module-Specific Patterns

### Signature Pad Component

**Location:** `/src/components/shared/SignaturePad.tsx`  
**Used in:** Work Orders, Contracts

**Implementation:**
```tsx
import SignaturePad from '@/components/shared/SignaturePad';

const [signature, setSignature] = useState<string>('');

<SignaturePad
  onSave={(dataUrl) => setSignature(dataUrl)}
  width={600}
  height={200}
/>
```

**Features:**
- Touch and mouse support
- Real-time isEmpty detection
- Clear and save functionality
- Saves as PNG data URL
- White background with black pen
- Customizable dimensions

**Visual Structure:**
```html
<div class="border-2 border-dashed border-gray-300 dark:border-dark-border rounded-lg p-4">
  <label class="block text-sm font-medium mb-2">Customer Signature</label>
  
  <!-- Canvas element -->
  <canvas 
    width="600"
    height="200"
    class="border border-gray-300 dark:border-dark-border rounded bg-white cursor-crosshair touch-none"
  />
  
  <!-- Controls -->
  <div class="flex justify-between items-center mt-3">
    <button 
      type="button"
      onClick={handleClear}
      class="btn-secondary btn-sm"
      disabled={isEmpty}
    >
      Clear
    </button>
    
    <span class="text-sm text-gray-500 dark:text-dark-text-tertiary">
      Sign above with mouse or touch
    </span>
    
    <button 
      type="button"
      onClick={handleSave}
      class="btn-primary btn-sm"
      disabled={isEmpty}
    >
      <CheckIcon class="w-4 h-4 mr-1" />
      Save Signature
    </button>
  </div>
</div>

<!-- Signature Display (after saving) -->
{signature && (
  <div class="mt-4 p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg border">
    <div class="flex items-center justify-between mb-2">
      <span class="text-sm font-medium">Signed by Customer</span>
      <button 
        onClick={handleRemove}
        class="text-sm text-red-600 hover:text-red-700"
      >
        Remove
      </button>
    </div>
    <img 
      src={signature} 
      alt="Customer signature" 
      class="border border-gray-300 rounded bg-white"
    />
  </div>
)}
```

**Button States:**
- **Default:** Blue primary button
- **Empty canvas:** Buttons disabled with reduced opacity
- **After signing:** Clear button enabled, Save button enabled
- **Saved:** Display mode with remove option

---

### PDF Invoice Generation

**Location:** Work Orders → Generate Invoice  
**Technology:** `@react-pdf/renderer`

**PDF Features:**
- A4 page layout
- Professional branding
- Company header with logo area
- Customer information section
- Line items table with calculations
- Status badges (paid, unpaid, overdue, partial)
- Subtotal, tax, discount, total display
- Payment history
- Notes section
- Footer with payment terms

**Download Button:**
```html
<button 
  onClick={handleDownloadPDF}
  disabled={generating}
  class="btn-secondary"
>
  {generating ? (
    <>
      <RefreshIcon class="w-5 h-5 animate-spin mr-2" />
      Generating PDF...
    </>
  ) : (
    <>
      <DocumentDownloadIcon class="w-5 h-5 mr-2" />
      Download Invoice PDF
    </>
  )}
</button>
```

**Email Invoice Button:**
```html
<button 
  onClick={handleSendEmail}
  disabled={sending}
  class="btn-primary"
>
  {sending ? (
    <>
      <RefreshIcon class="w-5 h-5 animate-spin mr-2" />
      Sending...
    </>
  ) : (
    <>
      <MailIcon class="w-5 h-5 mr-2" />
      Email to Customer
    </>
  )}
</button>
```

**Email Modal:**
```html
<div class="modal-content max-w-md">
  <div class="modal-header">
    <h3>Send Invoice via Email</h3>
  </div>
  
  <div class="modal-body space-y-4">
    <div>
      <label class="block text-sm font-medium mb-2">To:</label>
      <input 
        type="email"
        value={customerEmail}
        readOnly
        class="form-input bg-gray-50"
      />
    </div>
    
    <div>
      <label class="block text-sm font-medium mb-2">CC: (optional)</label>
      <input 
        type="email"
        placeholder="cc@example.com"
        class="form-input"
      />
    </div>
    
    <div>
      <label class="block text-sm font-medium mb-2">Custom Message: (optional)</label>
      <textarea 
        rows={4}
        placeholder="Add a personal message..."
        class="form-input resize-none"
      />
    </div>
    
    <div class="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200">
      <p class="text-sm text-blue-800 dark:text-blue-300">
        <InformationCircleIcon class="w-4 h-4 inline mr-1" />
        Invoice will be attached as PDF. A professional email template will be used.
      </p>
    </div>
  </div>
  
  <div class="modal-footer">
    <button class="btn-secondary" onClick={closeModal}>Cancel</button>
    <button class="btn-primary" onClick={handleConfirmSend}>
      <MailIcon class="w-5 h-5 mr-2" />
      Send Invoice
    </button>
  </div>
</div>
```

---

### Drag-and-Drop Sidebar

**Location:** Employee Portal - Main Sidebar  
**Technology:** `@dnd-kit`  
**Inspiration:** Apple Human Interface Guidelines

**Features:**
- Reorderable navigation items
- User-specific order saved to database
- Customize/Done toggle mode
- Smooth animations (200ms)
- Translucent backdrop blur
- Blue/purple gradient active states

**Toggle Button:**
```html
<button 
  onClick={toggleCustomizeMode}
  class="
    w-full px-4 py-2
    text-sm font-medium
    text-primary-600 dark:text-primary-400
    hover:bg-primary-50 dark:hover:bg-primary-900/20
    rounded-lg
    transition-colors duration-200
  "
>
  {customizeMode ? (
    <>
      <CheckIcon class="w-4 h-4 inline mr-2" />
      Done
    </>
  ) : (
    <>
      <AdjustmentsIcon class="w-4 h-4 inline mr-2" />
      Customize
    </>
  )}
</button>
```

**Nav Item (Edit Mode):**
```html
<div 
  class="
    nav-item group relative
    flex items-center gap-3
    px-4 py-3 rounded-lg
    cursor-grab active:cursor-grabbing
    hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary
    transition-all duration-200
  "
>
  {/* Drag handle (visible in edit mode) */}
  {customizeMode && (
    <div class="drag-handle">
      <svg class="w-5 h-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
        <circle cx="6" cy="5" r="1.5" />
        <circle cx="6" cy="10" r="1.5" />
        <circle cx="6" cy="15" r="1.5" />
        <circle cx="14" cy="5" r="1.5" />
        <circle cx="14" cy="10" r="1.5" />
        <circle cx="14" cy="15" r="1.5" />
      </svg>
    </div>
  )}
  
  {/* Icon */}
  <HomeIcon class="w-5 h-5 flex-shrink-0" />
  
  {/* Label */}
  <span class="flex-1 font-medium">Dashboard</span>
</div>
```

**Active State:**
```html
<div class="
  nav-item-active
  bg-gradient-to-r from-blue-500 to-purple-600
  text-white shadow-lg
  backdrop-blur-sm bg-opacity-90
">
  {/* Active item content */}
</div>
```

---

### Tech Daily View

**Location:** `/employee/dashboard` → Tech Daily View tab  
**Layout:** 6 AM - 8 PM grid with 6+ technician columns

**Structure:**
```html
<div class="tech-daily-view overflow-x-auto">
  <div class="min-w-[1400px]">
    {/* Header row */}
    <div class="grid grid-cols-7 border-b-2 border-gray-300 dark:border-dark-border">
      {/* Time column header */}
      <div class="col-span-1 p-4 bg-gray-50 dark:bg-dark-bg-tertiary font-semibold">
        Time
      </div>
      
      {/* Technician columns */}
      {technicians.map(tech => (
        <div key={tech.id} class="p-4 bg-gray-50 dark:bg-dark-bg-tertiary font-semibold text-center border-l">
          <div class="flex items-center justify-center gap-2">
            <div class="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
              <span class="text-sm font-bold text-primary-700">
                {tech.initials}
              </span>
            </div>
            <span>{tech.name}</span>
          </div>
        </div>
      ))}
    </div>
    
    {/* Time slots (6 AM - 8 PM in 1-hour blocks) */}
    {timeSlots.map(time => (
      <div key={time} class="grid grid-cols-7 border-b border-gray-200 dark:border-dark-border">
        {/* Time label */}
        <div class="col-span-1 p-4 bg-gray-50 dark:bg-dark-bg-tertiary text-sm font-medium">
          {time}
        </div>
        
        {/* Technician time slots */}
        {technicians.map(tech => (
          <div key={tech.id} class="relative h-20 border-l border-gray-200 dark:border-dark-border p-2">
            {/* Booking block (if exists for this time) */}
            {getBooking(tech.id, time) && (
              <div class={`
                absolute inset-2 rounded-lg p-2
                ${isEmergency ? 'bg-red-600 text-white border-2 border-red-900' : 'bg-blue-100 dark:bg-blue-900/20'}
                cursor-pointer hover:shadow-md transition-shadow
              `}>
                <div class="text-xs font-semibold truncate">
                  {isEmergency && <ExclamationIcon class="w-3 h-3 inline mr-1" />}
                  {booking.customer}
                </div>
                <div class="text-xs truncate opacity-75">
                  {booking.service}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    ))}
  </div>
</div>

{/* Print button */}
<button class="btn-secondary mt-4" onClick={handlePrint}>
  <PrinterIcon class="w-5 h-5 mr-2" />
  Print Schedule
</button>
```

**Emergency Indicator:**
```html
<div class="
  booking-block-emergency
  bg-red-600 text-white
  border-2 border-red-900
  animate-pulse-slow
">
  <ExclamationTriangleIcon class="w-4 h-4 inline mr-1" />
  <span class="font-bold">EMERGENCY</span>
  <div class="text-sm">{booking.customer}</div>
</div>
```

---

### Service Areas with Mapbox

**Location:** `/employee/service-areas`  
**Technology:** Mapbox GL JS

**Map Container:**
```html
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
  {/* Map (2/3 width on desktop) */}
  <div class="lg:col-span-2">
    <div class="bg-white dark:bg-dark-bg-secondary rounded-lg border overflow-hidden">
      <div class="p-4 border-b">
        <h3 class="text-lg font-semibold">Service Area Coverage</h3>
        <p class="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
          10-mile radius from each ZIP code
        </p>
      </div>
      
      {/* Mapbox container */}
      <div 
        ref={mapContainerRef}
        class="w-full h-[600px] relative"
      />
      
      {/* Map controls */}
      <div class="absolute top-20 right-4 flex flex-col gap-2">
        <button 
          onClick={handleFitBounds}
          class="p-2 bg-white dark:bg-dark-bg-secondary shadow-lg rounded-lg hover:bg-gray-50"
          title="Fit all areas"
        >
          <ViewfinderCircleIcon class="w-5 h-5" />
        </button>
        
        <button 
          onClick={handleZoomIn}
          class="p-2 bg-white dark:bg-dark-bg-secondary shadow-lg rounded-lg hover:bg-gray-50"
        >
          <PlusIcon class="w-5 h-5" />
        </button>
        
        <button 
          onClick={handleZoomOut}
          class="p-2 bg-white dark:bg-dark-bg-secondary shadow-lg rounded-lg hover:bg-gray-50"
        >
          <MinusIcon class="w-5 h-5" />
        </button>
      </div>
    </div>
  </div>
  
  {/* ZIP code list (1/3 width on desktop) */}
  <div class="lg:col-span-1">
    <div class="bg-white dark:bg-dark-bg-secondary rounded-lg border p-6">
      <h3 class="text-lg font-semibold mb-4">ZIP Codes</h3>
      
      {/* Search */}
      <div class="relative mb-4">
        <SearchIcon class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search ZIP codes..."
          class="form-input pl-10"
        />
      </div>
      
      {/* Add ZIP form (admin only) */}
      {hasAdminAccess && (
        <div class="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <input
            type="text"
            placeholder="Enter ZIP code"
            class="form-input mb-2"
            maxLength={5}
          />
          <button class="btn-primary btn-sm w-full">
            <PlusIcon class="w-4 h-4 mr-1" />
            Add ZIP Code
          </button>
        </div>
      )}
      
      {/* ZIP list */}
      <div class="space-y-2 max-h-[500px] overflow-y-auto">
        {zipCodes.map(zip => (
          <div key={zip.code} class="
            flex items-center justify-between
            p-3 rounded-lg
            border border-gray-200 dark:border-dark-border
            hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary
            cursor-pointer
            transition-colors
          ">
            <div class="flex-1">
              <div class="font-semibold">{zip.code}</div>
              <div class="text-sm text-gray-600">
                {zip.city}, {zip.state}
              </div>
            </div>
            
            {hasAdminAccess && (
              <button 
                onClick={() => handleRemoveZip(zip.code)}
                class="text-red-600 hover:text-red-700 p-1"
              >
                <TrashIcon class="w-5 h-5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  </div>
</div>
```

**Map Marker Popup:**
```html
<div class="mapbox-popup p-3 min-w-[200px]">
  <div class="font-semibold text-lg mb-1">{zip.code}</div>
  <div class="text-sm text-gray-600 mb-2">
    {zip.city}, {zip.state}
  </div>
  <div class="text-xs text-gray-500">
    County: {zip.county}
  </div>
  <div class="text-xs text-gray-500 mt-1">
    Added: {formatDate(zip.dateAdded)}
  </div>
</div>
```

---

### Audit Logs Table

**Location:** `/employee/audit-logs` (Admin only)

**Filters Bar:**
```html
<div class="bg-white dark:bg-dark-bg-secondary rounded-lg border p-6 mb-6">
  <h3 class="text-lg font-semibold mb-4">Filters</h3>
  
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
    {/* Employee filter */}
    <div>
      <label class="block text-sm font-medium mb-2">Employee</label>
      <select class="form-select">
        <option value="">All Employees</option>
        {employees.map(emp => (
          <option value={emp.id}>{emp.name}</option>
        ))}
      </select>
    </div>
    
    {/* Action filter */}
    <div>
      <label class="block text-sm font-medium mb-2">Action</label>
      <select class="form-select">
        <option value="">All Actions</option>
        <option value="create">Create</option>
        <option value="update">Update</option>
        <option value="delete">Delete</option>
        <option value="login">Login</option>
        <option value="logout">Logout</option>
      </select>
    </div>
    
    {/* Date range */}
    <div>
      <label class="block text-sm font-medium mb-2">Start Date</label>
      <input type="date" class="form-input" />
    </div>
    
    <div>
      <label class="block text-sm font-medium mb-2">End Date</label>
      <input type="date" class="form-input" />
    </div>
  </div>
  
  <div class="flex items-center gap-3 mt-4">
    <button class="btn-primary">
      <FilterIcon class="w-4 h-4 mr-2" />
      Apply Filters
    </button>
    
    <button class="btn-secondary">
      <XIcon class="w-4 h-4 mr-2" />
      Clear
    </button>
    
    <button class="btn-secondary ml-auto">
      <DownloadIcon class="w-4 h-4 mr-2" />
      Export CSV
    </button>
  </div>
</div>
```

**Audit Table:**
```html
<div class="overflow-x-auto rounded-lg border">
  <table class="w-full">
    <thead class="bg-gray-50 dark:bg-dark-bg-tertiary">
      <tr>
        <th class="px-6 py-3 text-left text-xs font-medium uppercase">Timestamp</th>
        <th class="px-6 py-3 text-left text-xs font-medium uppercase">Employee</th>
        <th class="px-6 py-3 text-left text-xs font-medium uppercase">Action</th>
        <th class="px-6 py-3 text-left text-xs font-medium uppercase">Table</th>
        <th class="px-6 py-3 text-left text-xs font-medium uppercase">IP Address</th>
        <th class="px-6 py-3 text-right text-xs font-medium uppercase">Details</th>
      </tr>
    </thead>
    
    <tbody class="bg-white dark:bg-dark-bg-secondary divide-y">
      {logs.map(log => (
        <tr class="hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary">
          <td class="px-6 py-4 whitespace-nowrap text-sm">
            {formatDateTime(log.timestamp)}
          </td>
          
          <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
            {log.employeeName}
          </td>
          
          <td class="px-6 py-4 whitespace-nowrap">
            <span class={`badge-action-${log.action}`}>
              {log.action}
            </span>
          </td>
          
          <td class="px-6 py-4 whitespace-nowrap text-sm">
            {log.tableName}
          </td>
          
          <td class="px-6 py-4 whitespace-nowrap text-sm font-mono">
            {log.ipAddress}
          </td>
          
          <td class="px-6 py-4 whitespace-nowrap text-right">
            <button 
              onClick={() => openDetailModal(log)}
              class="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              View Details →
            </button>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

**Detail Modal (JSON Diff):**
```html
<div class="modal-content max-w-4xl">
  <div class="modal-header">
    <h3>Audit Log Details</h3>
  </div>
  
  <div class="modal-body space-y-4">
    {/* Meta info */}
    <div class="grid grid-cols-2 gap-4 p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg">
      <div>
        <span class="text-sm text-gray-600">Employee:</span>
        <p class="font-medium">{log.employeeName}</p>
      </div>
      <div>
        <span class="text-sm text-gray-600">Timestamp:</span>
        <p class="font-medium">{formatDateTime(log.timestamp)}</p>
      </div>
      <div>
        <span class="text-sm text-gray-600">Action:</span>
        <p><span class={`badge-action-${log.action}`}>{log.action}</span></p>
      </div>
      <div>
        <span class="text-sm text-gray-600">IP Address:</span>
        <p class="font-mono text-sm">{log.ipAddress}</p>
      </div>
    </div>
    
    {/* Before/After comparison */}
    {log.action === 'update' && (
      <div class="grid grid-cols-2 gap-4">
        <div>
          <h4 class="font-semibold mb-2 flex items-center gap-2">
            <span class="w-3 h-3 rounded-full bg-red-500"></span>
            Before
          </h4>
          <pre class="p-4 bg-red-50 dark:bg-red-900/10 rounded-lg text-sm overflow-auto max-h-96 border border-red-200">
            {JSON.stringify(log.oldData, null, 2)}
          </pre>
        </div>
        
        <div>
          <h4 class="font-semibold mb-2 flex items-center gap-2">
            <span class="w-3 h-3 rounded-full bg-green-500"></span>
            After
          </h4>
          <pre class="p-4 bg-green-50 dark:bg-green-900/10 rounded-lg text-sm overflow-auto max-h-96 border border-green-200">
            {JSON.stringify(log.newData, null, 2)}
          </pre>
        </div>
      </div>
    )}
    
    {/* Created data */}
    {log.action === 'create' && (
      <div>
        <h4 class="font-semibold mb-2">Created Data</h4>
        <pre class="p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg text-sm overflow-auto max-h-96">
          {JSON.stringify(log.newData, null, 2)}
        </pre>
      </div>
    )}
  </div>
  
  <div class="modal-footer">
    <button class="btn-secondary" onClick={closeModal}>Close</button>
  </div>
</div>
```

---

### Booking Wizard (6-Step)

**Step indicator:**
```html
<div class="flex items-center justify-between mb-8">
  {steps.map((step, index) => (
    <div class="flex items-center" key={step}>
      <!-- Step circle -->
      <div class={`
        w-10 h-10 rounded-full flex items-center justify-center
        ${index <= currentStep ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'}
        ${index === currentStep ? 'ring-4 ring-primary-100' : ''}
      `}>
        {index < currentStep ? <CheckIcon class="w-5 h-5" /> : index + 1}
      </div>
      
      <!-- Connector line -->
      {index < steps.length - 1 && (
        <div class={`
          h-1 w-16 mx-2
          ${index < currentStep ? 'bg-primary-600' : 'bg-gray-200'}
        `} />
      )}
    </div>
  ))}
</div>

<!-- Step content -->
<div class="bg-white rounded-lg p-8 shadow-lg">
  {/* Current step content */}
</div>

<!-- Navigation -->
<div class="flex justify-between mt-6">
  <button class="btn-secondary" disabled={currentStep === 0}>
    Previous
  </button>
  <button class="btn-primary">
    {currentStep === steps.length - 1 ? 'Complete Booking' : 'Next'}
  </button>
</div>
```

### Calendar

**Color coding toggle:**
```html
<div class="flex items-center gap-2">
  <label class="text-sm font-medium">Color by:</label>
  <select class="form-select">
    <option value="technician">Technician</option>
    <option value="service">Service Type</option>
  </select>
</div>
```

**Emergency booking indicator:**
```html
<div class="fc-event bg-red-600 text-white border-l-4 border-red-900">
  <div class="flex items-center gap-2">
    <ExclamationIcon class="w-4 h-4" />
    <span class="font-bold">EMERGENCY</span>
  </div>
  <div>AC Repair - John Doe</div>
</div>
```

**Tech Daily View (6-column layout):**
```html
<div class="overflow-x-auto">
  <div class="grid grid-cols-7 min-w-[1400px]">
    <!-- Time column -->
    <div class="border-r">
      <div class="h-12 border-b font-semibold p-2">Time</div>
      {timeSlots.map(time => (
        <div class="h-20 border-b p-2 text-sm text-gray-600">{time}</div>
      ))}
    </div>
    
    <!-- Technician columns (6) -->
    {technicians.map(tech => (
      <div class="border-r">
        <div class="h-12 border-b font-semibold p-2 bg-gray-50">
          {tech.name}
        </div>
        {/* Booking blocks */}
      </div>
    ))}
  </div>
</div>
```

### Service Dashboard

**Today's schedule card:**
```html
<div class="bg-white rounded-lg border p-6">
  <h3 class="text-lg font-semibold mb-4 flex items-center gap-2">
    <CalendarIcon class="w-5 h-5 text-primary-600" />
    Today's Schedule
  </h3>
  
  <div class="space-y-3">
    {appointments.map(apt => (
      <div class="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50">
        <div class="flex items-center gap-3">
          <div class="w-2 h-2 rounded-full bg-blue-500"></div>
          <div>
            <div class="font-medium">{apt.customer}</div>
            <div class="text-sm text-gray-600">{apt.service}</div>
          </div>
        </div>
        <div class="text-right">
          <div class="font-medium">{apt.time}</div>
          <div class="text-sm text-gray-500">{apt.technician}</div>
        </div>
      </div>
    ))}
  </div>
</div>
```

**Quick action buttons:**
```html
<div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
  <button class="btn-card">
    <PlusIcon class="w-6 h-6 text-primary-600 mb-2" />
    <span class="font-medium">New Booking</span>
  </button>
  
  <button class="btn-card">
    <UserPlusIcon class="w-6 h-6 text-green-600 mb-2" />
    <span class="font-medium">Add Client</span>
  </button>
  
  <button class="btn-card">
    <DocumentIcon class="w-6 h-6 text-blue-600 mb-2" />
    <span class="font-medium">Create Invoice</span>
  </button>
  
  <button class="btn-card">
    <ClipboardCheckIcon class="w-6 h-6 text-purple-600 mb-2" />
    <span class="font-medium">Complete Job</span>
  </button>
</div>

<style>
.btn-card {
  @apply flex flex-col items-center justify-center
         h-24 p-4
         bg-white rounded-lg border-2 border-gray-200
         hover:border-primary-300 hover:shadow-md
         transition-all duration-200;
}
</style>
```

### Client Database

**Client card:**
```html
<div class="bg-white rounded-lg border hover:border-primary-300 hover:shadow-md transition-all cursor-pointer">
  <div class="p-6">
    <!-- Header -->
    <div class="flex items-start justify-between mb-4">
      <div>
        <h3 class="text-lg font-semibold">{client.name}</h3>
        <p class="text-sm text-gray-600">{client.email}</p>
      </div>
      <button class="btn-icon" aria-label="More options">
        <DotsVerticalIcon class="w-5 h-5" />
      </button>
    </div>
    
    <!-- Info grid -->
    <div class="grid grid-cols-2 gap-4 text-sm">
      <div>
        <span class="text-gray-500">Phone:</span>
        <p class="font-medium">{client.phone}</p>
      </div>
      <div>
        <span class="text-gray-500">ZIP:</span>
        <p class="font-medium">{client.zip}</p>
      </div>
      <div>
        <span class="text-gray-500">Jobs:</span>
        <p class="font-medium">{client.jobCount}</p>
      </div>
      <div>
        <span class="text-gray-500">Lifetime Value:</span>
        <p class="font-medium text-green-600">${client.ltv}</p>
      </div>
    </div>
    
    <!-- Equipment -->
    {client.equipment?.length > 0 && (
      <div class="mt-4 pt-4 border-t">
        <p class="text-sm text-gray-500 mb-2">Equipment:</p>
        <div class="flex flex-wrap gap-2">
          {client.equipment.map(eq => (
            <span class="badge-equipment-{eq.type}">{eq.name}</span>
          ))}
        </div>
      </div>
    )}
  </div>
</div>
```

### Equipment Database

**Equipment type badges (as previously defined in Color System section)**

### Invoices

**Invoice status badge usage:**
```html
<span class={`badge-invoice-${invoice.status}`}>
  {invoice.status === 'paid' && <CheckIcon class="w-3 h-3" />}
  {invoice.status === 'overdue' && <ExclamationIcon class="w-3 h-3" />}
  {invoice.status}
</span>
```

**Invoice actions:**
```html
<div class="flex items-center gap-2">
  <button class="btn-secondary btn-sm">
    <EyeIcon class="w-4 h-4 mr-1" />
    View
  </button>
  <button class="btn-secondary btn-sm">
    <DownloadIcon class="w-4 h-4 mr-1" />
    PDF
  </button>
  <button class="btn-secondary btn-sm">
    <MailIcon class="w-4 h-4 mr-1" />
    Send
  </button>
  <button class="btn-icon">
    <DotsVerticalIcon class="w-4 h-4" />
  </button>
</div>
```

### Work Orders

**Signature pad:**
```html
<div class="border-2 border-dashed border-gray-300 rounded-lg p-4">
  <label class="block text-sm font-medium mb-2">Customer Signature</label>
  <canvas 
    ref={signatureRef}
    width="600"
    height="200"
    class="border border-gray-300 rounded bg-white cursor-crosshair"
  />
  <div class="flex justify-between mt-2">
    <button class="btn-secondary btn-sm" onClick={clearSignature}>
      Clear
    </button>
    <span class="text-sm text-gray-500">
      Sign above with mouse or touch
    </span>
  </div>
</div>
```

### Financial Dashboard

**Stat card:**
```html
<div class="bg-white rounded-lg border p-6">
  <div class="flex items-center justify-between mb-4">
    <h3 class="text-sm font-medium text-gray-600">Total Revenue</h3>
    <div class="p-2 bg-green-100 rounded-lg">
      <CurrencyDollarIcon class="w-5 h-5 text-green-600" />
    </div>
  </div>
  
  <div class="flex items-baseline gap-2">
    <span class="text-3xl font-bold">$142,500</span>
    <span class="text-sm text-green-600 flex items-center">
      <ArrowUpIcon class="w-4 h-4" />
      12% from last month
    </span>
  </div>
  
  <div class="mt-4 pt-4 border-t">
    <a href="#" class="text-sm text-primary-600 hover:text-primary-700">
      View details →
    </a>
  </div>
</div>
```

### Notification Center

**Notification item:**
```html
<div class={`
  p-4 border-b last:border-b-0
  hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary
  cursor-pointer transition-colors
  ${notification.read ? 'opacity-60' : 'bg-blue-50/50 dark:bg-blue-900/10'}
`}>
  <div class="flex items-start gap-3">
    <!-- Icon -->
    <div class="flex-shrink-0 mt-1">
      {getNotificationIcon(notification.type)}
    </div>
    
    <!-- Content -->
    <div class="flex-1 min-w-0">
      <p class="text-sm font-medium text-gray-900 dark:text-dark-text-primary">
        {notification.title}
      </p>
      <p class="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
        {notification.message}
      </p>
      <p class="text-xs text-gray-500 dark:text-dark-text-tertiary mt-2">
        {formatTimeAgo(notification.createdAt)}
      </p>
    </div>
    
    <!-- Unread indicator -->
    {!notification.read && (
      <div class="w-2 h-2 bg-primary-600 rounded-full flex-shrink-0 mt-2"></div>
    )}
  </div>
</div>
```

### Command Palette (⌘K)

**Search modal:**
```html
<div class="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-[15vh] p-4">
  <div class="bg-white dark:bg-dark-bg-secondary rounded-lg shadow-2xl max-w-2xl w-full overflow-hidden">
    <!-- Search input -->
    <div class="flex items-center gap-3 p-4 border-b">
      <SearchIcon class="w-5 h-5 text-gray-400" />
      <input 
        type="text"
        placeholder="Search customers, bookings, equipment..."
        class="flex-1 bg-transparent border-none outline-none text-lg"
        autoFocus
      />
      <kbd class="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 rounded">ESC</kbd>
    </div>
    
    <!-- Results -->
    <div class="max-h-96 overflow-y-auto">
      {results.map((result, index) => (
        <div 
          class={`
            p-4 flex items-center gap-3
            hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary
            cursor-pointer
            ${index === selectedIndex ? 'bg-primary-50 dark:bg-primary-900/20' : ''}
          `}
        >
          {getResultIcon(result.type)}
          <div class="flex-1">
            <p class="font-medium">{result.title}</p>
            <p class="text-sm text-gray-600">{result.subtitle}</p>
          </div>
          <span class="badge-{result.type}">{result.type}</span>
        </div>
      ))}
    </div>
    
    <!-- Footer -->
    <div class="p-3 bg-gray-50 dark:bg-dark-bg-primary border-t flex items-center justify-between text-xs text-gray-600">
      <div class="flex gap-4">
        <span><kbd>↑↓</kbd> Navigate</span>
        <span><kbd>Enter</kbd> Select</span>
        <span><kbd>ESC</kbd> Close</span>
      </div>
    </div>
  </div>
</div>
```

---

## 📱 Mobile Patterns (Additional)

### Bottom Navigation (Mobile)

```html
<nav class="md:hidden fixed bottom-0 inset-x-0 bg-white dark:bg-dark-bg-secondary border-t z-40">
  <div class="grid grid-cols-4 h-16">
    <a href="/dashboard" class="flex flex-col items-center justify-center gap-1">
      <HomeIcon class="w-6 h-6" />
      <span class="text-xs">Home</span>
    </a>
    <a href="/calendar" class="flex flex-col items-center justify-center gap-1">
      <CalendarIcon class="w-6 h-6" />
      <span class="text-xs">Calendar</span>
    </a>
    <a href="/clients" class="flex flex-col items-center justify-center gap-1">
      <UserGroupIcon class="w-6 h-6" />
      <span class="text-xs">Clients</span>
    </a>
    <a href="/more" class="flex flex-col items-center justify-center gap-1">
      <DotsHorizontalIcon class="w-6 h-6" />
      <span class="text-xs">More</span>
    </a>
  </div>
</nav>
```

### Pull to Refresh

```typescript
// Visual indicator during pull
<div class="relative">
  {isPulling && (
    <div class="absolute top-0 left-1/2 -translate-x-1/2 pt-4">
      <RefreshIcon class="w-6 h-6 text-primary-600 animate-spin" />
    </div>
  )}
  
  <div 
    onTouchStart={handleTouchStart}
    onTouchMove={handleTouchMove}
    onTouchEnd={handleTouchEnd}
    style={{ transform: `translateY(${pullDistance}px)` }}
  >
    {/* Content */}
  </div>
</div>
```

---

## 🔄 Update Protocol

### Before Creating/Modifying UI

1. **Search this document** for existing patterns
2. **Check the relevant section** (buttons, forms, modals, etc.)
3. **Follow existing patterns** unless there's a compelling reason to deviate
4. **Verify color contrast** using WebAIM Contrast Checker
5. **Test keyboard navigation** (Tab, Enter, Escape, Arrow keys)
6. **Verify responsive behavior** at all breakpoints

### After Creating/Modifying UI

1. **Update this document** with the new pattern
2. **Add code example** to the relevant section
3. **Document any new colors** in the Color System section
4. **Document any new animations** in the Animation section
5. **Add accessibility notes** if applicable
6. **Include screenshot or visual reference** (optional but recommended)
7. **Tag related modules** in Module-Specific Patterns section

### Example Update Entry

```markdown
#### New Component: Rating Stars

**Location:** `/src/components/shared/RatingStars.tsx`
**Used in:** Work Orders (customer satisfaction)

**Visual:**
★★★★☆ (4 out of 5 stars)

**Code:**
```html
<div class="flex items-center gap-1">
  {[1, 2, 3, 4, 5].map(star => (
    <svg 
      key={star}
      class={`w-5 h-5 ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`}
      fill="currentColor"
      viewBox="0 0 20 20"
    >
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
    </svg>
  ))}
  <span class="ml-2 text-sm text-gray-600">{rating} / 5</span>
</div>
```

**Colors:**
- Active star: `text-yellow-400` (#FBBF24)
- Inactive star: `text-gray-300` (#D1D5DB)

**Interaction:**
- Clickable for rating input
- Hover preview: `hover:text-yellow-300`
- Focus ring on keyboard navigation

**Accessibility:**
- aria-label: "Rate 4 out of 5 stars"
- Keyboard navigable (arrow keys to change rating)
```

---

## 📊 Component Checklist

When creating a new component, ensure it meets these criteria:

- [ ] Supports both light and dark themes
- [ ] Has proper hover, focus, and active states
- [ ] Includes disabled state (if applicable)
- [ ] Works on mobile (touch-friendly)
- [ ] Keyboard accessible (Tab, Enter, Escape, Arrows)
- [ ] Has proper ARIA labels
- [ ] Color contrast passes WCAG AA (4.5:1 minimum)
- [ ] Animations respect `prefers-reduced-motion`
- [ ] Has loading state (if data-dependent)
- [ ] Has error state (if can fail)
- [ ] Has empty state (if displays list/collection)
- [ ] Documented in UI_GUIDELINES.md

---

## 🎓 Resources & References

### Internal Documentation
- README.md - Complete feature list
- Database schema documentation
- API endpoint documentation

### External Guidelines
- [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines)
- [Material Design 3](https://m3.material.io)
- [Samsung One UI Design Guidelines](https://developer.samsung.com/one-ui)
- [WCAG 2.2 Accessibility Standards](https://www.w3.org/TR/WCAG22/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

### Tools
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Figma](https://figma.com) - Design mockups
- [Storybook](https://storybook.js.org) - Component documentation (recommended)

---

**Document Version:** 1.0.0  
**Last Updated:** October 13, 2025  
**Maintainer:** Development Team  
**Review Cycle:** Update after any significant UI changes

---

*This is a living document. All team members are responsible for keeping it up to date.*

---

## 🚨 UI CONSISTENCY FIXES - OCTOBER 2025

This section documents solutions for the 30 UI consistency issues identified in the October 2025 audit.

---

### CRITICAL ISSUE #1: Authentication Flow UI Differentiation

**Problem:** Employee login using same glass morphism as public pages.  
**Solution:** Employee portal uses distinct professional styling.

**Implementation:**
- **Employee Login:** Solid white/gray-800 background, standard shadow, NO glass morphism
- **Public Pages:** Glass morphism with gradients (existing)
- **Visual Indicator:** "Employee Portal" badge at top of login form

```tsx
// Employee Login Styling
<div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border">
  <div className="inline-flex items-center px-3 py-1 text-xs font-medium
    text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/30
    rounded-full border border-blue-200">
    Employee Portal
  </div>
</div>
```

**Component:** `/src/app/employee/login/page.tsx`

---

### CRITICAL ISSUE #3: Emergency/Urgent Indicators

**Problem:** No consistent emergency visual treatment across modules.  
**Solution:** Standardized emergency badge component with multiple variants.

**Emergency Badge Variants:**
1. **badge** - Small inline badge with pulse animation
2. **banner** - Full-width alert banner  
3. **inline** - Text with icon
4. **icon** - Icon only

**Visual Treatment:**
- Color: Red (bg-red-100, text-red-700, border-red-500)
- Animation: Pulse effect (optional, default ON)
- Icon: Warning triangle with exclamation mark
- Always includes ARIA labels for accessibility

```tsx
import { EmergencyBadge, PriorityBadge } from '@/components/ui/EmergencyBadge';

// Usage in calendar events
<EmergencyBadge isEmergency={true} variant="badge" size="md" />

// Usage in work order details
<EmergencyBadge isEmergency={true} variant="banner" />

// Non-emergency priority levels
<PriorityBadge priority="high" size="md" />
```

**Component:** `/src/components/ui/EmergencyBadge.tsx`

**Used in:** Calendar events, service dashboard, work orders, notifications, booking forms

---

### CRITICAL ISSUE #4: Mobile Navigation Patterns

**Problem:** No mobile navigation specification for responsive design.  
**Solution:** Three-tier mobile navigation system.

**Mobile Navigation Components:**

1. **Mobile Bottom Nav** (< 768px)
   - Fixed bottom position with safe area insets
   - Max 5 navigation items
   - 48px touch targets
   - Active state indication
   - Badge support for counts

2. **Mobile Overlay Sidebar** (< 768px)
   - Slides in from left
   - Swipe-to-close gesture support
   - Backdrop overlay
   - Escape key closes
   - Focus trap implementation

3. **Tablet Collapsible Sidebar** (768px - 1024px)
   - Collapsible to icon-only mode
   - Tooltips in collapsed state
   - Persistent visibility
   - Toggle button

```tsx
import { 
  MobileBottomNav, 
  MobileHamburgerButton,
  MobileOverlaySidebar,
  TabletCollapsibleSidebar 
} from '@/components/ui/MobileNavigation';

// Bottom nav for key actions
<MobileBottomNav items={navItems} />

// Overlay sidebar with full menu
<MobileOverlaySidebar 
  isOpen={isOpen} 
  onClose={() => setIsOpen(false)} 
  items={navItems} 
/>
```

**Component:** `/src/components/ui/MobileNavigation.tsx`

---

### CRITICAL ISSUE #5: Payment Processing UI

**Problem:** No standardized payment form UI with Stripe integration.  
**Solution:** Complete payment form component with security indicators.

**Payment Form Features:**
- Amount summary breakdown (subtotal, fees, tax, total)
- Stripe Card Element integration
- Loading states during processing
- Error handling with inline messages
- Security badges (SSL, PCI Compliant, Stripe)
- Success modal with transaction details

```tsx
import { PaymentForm, PaymentSuccessModal } from '@/components/ui/PaymentForm';

<PaymentForm
  amount={500.00}
  serviceFee={25.00}
  taxAmount={35.00}
  onSuccess={(paymentIntentId) => handleSuccess(paymentIntentId)}
  onError={(error) => handleError(error)}
/>
```

**Component:** `/src/components/ui/PaymentForm.tsx`

---

### HIGH PRIORITY ISSUE #6: Button Sizing Standards

**Problem:** No context-specific button size guidelines.  
**Solution:** Four standardized button sizes with clear usage contexts.

**Button Size System:**

| Size | Height | Context | Touch Target |
|------|--------|---------|--------------|
| **sm** | 32px | Table actions, compact toolbars | Desktop only |
| **md** | 40px | Default forms, modal actions | Default |
| **lg** | 48px | Page headers, primary CTAs | Mobile minimum |
| **xl** | 56px | Hero sections, landing pages | Large CTAs |

**Variants:**
- **primary** - Main actions (blue)
- **secondary** - Alternative actions (gray border)
- **destructive** - Delete/remove actions (red)
- **ghost** - Subtle actions (transparent)
- **outline** - Emphasized outline (blue border)

```tsx
import { Button, IconButton, ButtonGroup } from '@/components/ui/Button';

// Standard button
<Button variant="primary" size="md" isLoading={false}>
  Save Changes
</Button>

// Icon-only button
<IconButton 
  icon={<TrashIcon />} 
  variant="destructive" 
  size="sm"
  aria-label="Delete item"
/>

// Grouped buttons
<ButtonGroup>
  <Button variant="secondary">Cancel</Button>
  <Button variant="primary">Save</Button>
</ButtonGroup>
```

**Component:** `/src/components/ui/Button.tsx`

---

### HIGH PRIORITY ISSUE #7: Badge Styling Consistency

**Problem:** Inconsistent badge patterns across modules.  
**Solution:** Badge pattern decision tree with specialized variants.

**Badge Pattern Decision Tree:**

1. **Status Badges** → Use dot + background + text
   - Purpose: Show status progression
   - Example: Scheduled, In Progress, Completed

2. **Priority Badges** → Use icon + background + text
   - Purpose: Indicate importance level
   - Example: High, Medium, Low Priority

3. **Count Badges** → Solid, small, white text
   - Purpose: Show numerical counts
   - Example: Notification count, unread messages

4. **Category/Tag Badges** → Outlined, no background
   - Purpose: Label and categorize
   - Example: Tags, filters, categories

5. **Equipment Type Badges** → Background + text only
   - Purpose: Quick equipment identification
   - Example: Furnace, AC, Heat Pump

**Badge Styles:**
- **solid** - Filled background
- **outlined** - Border only
- **subtle** - Light background (default)

```tsx
import { Badge, CountBadge, StatusBadge, EquipmentBadge } from '@/components/ui/Badge';

// Status badge with dot
<StatusBadge status="in-progress" size="md" />

// Equipment type badge
<EquipmentBadge type="furnace" size="md" />

// Count badge
<CountBadge count={5} variant="error" />

// Custom badge
<Badge variant="success" style="subtle" withDot>
  Active
</Badge>
```

**Component:** `/src/components/ui/Badge.tsx`

---

### HIGH PRIORITY ISSUE #8: Modal Size Standards

**Problem:** No guidance on modal sizing for different contexts.  
**Solution:** Six modal sizes with clear usage guidelines.

**Modal Size Guide:**

| Size | Width | Use Case |
|------|-------|----------|
| **sm** | 384px | Confirmations, simple alerts, delete dialogs |
| **md** | 448px | Standard forms, short content (DEFAULT) |
| **lg** | 512px | Complex forms, medium content |
| **xl** | 576px | Rich content, detailed forms |
| **2xl** | 672px | Wide layouts, data tables |
| **full** | 100% | Immersive experiences, multi-step wizards |

**Mobile Behavior:** All sizes become full-screen on mobile (< 640px)

**Features:**
- Backdrop click to close (optional)
- Escape key to close (optional)
- Focus trap
- Body scroll lock
- Accessible ARIA labels

```tsx
import { Modal, ConfirmModal } from '@/components/ui/Modal';

// Standard modal
<Modal 
  isOpen={isOpen} 
  onClose={handleClose}
  size="md"
  title="Edit Customer"
  footer={
    <>
      <Button variant="secondary" onClick={handleClose}>Cancel</Button>
      <Button variant="primary" onClick={handleSave}>Save</Button>
    </>
  }
>
  <form>...</form>
</Modal>

// Confirmation dialog
<ConfirmModal
  isOpen={isOpen}
  onClose={handleClose}
  onConfirm={handleDelete}
  title="Delete Customer"
  message="Are you sure? This action cannot be undone."
  variant="destructive"
/>
```

**Component:** `/src/components/ui/Modal.tsx`

---

### HIGH PRIORITY ISSUE #9: Pagination Pattern

**Problem:** Inconsistent pagination across tables, lists, and search results.  
**Solution:** Unified pagination component with three responsive variants.

**Pagination Variants:**

1. **minimal** - Previous/Next only (mobile < 640px)
2. **simple** - Previous/Next + page info (tablet 640px - 1024px)
3. **full** - All page numbers with ellipsis (desktop > 1024px)

**Features:**
- Page number algorithm with ellipsis for many pages
- Items per page selector (10, 20, 50, 100)
- First/Last page buttons
- Keyboard navigation
- Result count display
- Responsive breakpoints

```tsx
import { Pagination } from '@/components/ui/Pagination';

<Pagination
  currentPage={1}
  totalPages={10}
  totalItems={200}
  itemsPerPage={20}
  onPageChange={(page) => setCurrentPage(page)}
  onItemsPerPageChange={(size) => setItemsPerPage(size)}
  variant="full"
  showItemsPerPage={true}
/>
```

**Component:** `/src/components/ui/Pagination.tsx`

---

### HIGH PRIORITY ISSUE #10: Search Bar Styling

**Problem:** Inconsistent search bar patterns across contexts.  
**Solution:** Three search variants with standardized styling.

**Search Bar Variants:**

1. **Global Search** - Command palette (⌘K)
   - Large size (h-12)
   - Keyboard shortcut badge
   - Full-screen overlay results
   - Category-based grouping

2. **Page Search** - Header/sidebar placement
   - Medium size (h-10)
   - Instant results dropdown
   - Clear button when has value
   - Loading spinner

3. **Table Filter** - Compact inline search
   - Small size (h-8)
   - Filters visible rows
   - Left-aligned icon
   - Minimal styling

**Features:**
- Debounced search (300ms default)
- Loading state indicator
- Clear button
- Keyboard shortcut display
- Icon placement: always left
- Results dropdown component included

```tsx
import { SearchBar, SearchResultsDropdown } from '@/components/ui/SearchBar';

// Page-level search
<SearchBar
  variant="page"
  size="md"
  placeholder="Search customers..."
  value={searchTerm}
  onChange={setSearchTerm}
  onSearch={handleSearch}
  isLoading={isSearching}
/>

// Search results dropdown
<SearchResultsDropdown
  results={searchResults}
  isLoading={isSearching}
  groupByCategory={true}
  emptyMessage="No customers found"
/>

// Table filter
<SearchBar
  variant="table"
  size="sm"
  placeholder="Filter..."
  onChange={setFilter}
/>
```

**Component:** `/src/components/ui/SearchBar.tsx`

---

## 📐 Component Usage Guidelines Summary

### Button Sizing Contexts
- **Table actions:** sm (32px)
- **Form buttons:** md (40px) - DEFAULT
- **Page headers:** lg (48px)
- **Hero CTAs:** xl (56px)
- **Mobile touch targets:** lg minimum (48px)

### Badge Pattern Selection
- **Status progression:** StatusBadge with dot
- **Equipment identification:** EquipmentBadge
- **Notification counts:** CountBadge
- **Tags/filters:** Badge with outline style
- **Priority levels:** PriorityBadge

### Modal Sizing Selection
- **Confirmations:** sm (384px)
- **Standard forms:** md (448px) - DEFAULT
- **Complex forms:** lg (512px)
- **Data tables:** 2xl (672px)
- **Wizards:** full

### Search Bar Selection
- **Global navigation:** global variant with ⌘K
- **Page-level:** page variant with dropdown
- **Table filtering:** table variant, compact

### Pagination Selection
- **Mobile:** minimal variant
- **Tablet:** simple variant
- **Desktop:** full variant with page numbers

---

## 🎯 Accessibility Requirements

All new components follow WCAG 2.2 Level AA standards:

### Keyboard Navigation
- All interactive elements accessible via Tab key
- Focus indicators visible (2px outline, 2px offset)
- Escape key closes modals and dropdowns
- Arrow keys navigate search results and pagination

### Screen Reader Support
- Semantic HTML elements
- ARIA labels for icon-only buttons
- ARIA live regions for dynamic content
- Role attributes for custom components

### Color Contrast
- Text contrast ratio: minimum 4.5:1
- Large text contrast: minimum 3:1
- Interactive elements: clear visual indicators

### Touch Targets
- Minimum 44px × 44px (iOS HIG)
- Mobile buttons: 48px height minimum
- Adequate spacing between targets

---

## 📱 Mobile-First Responsive Patterns

### Navigation
- **Mobile (< 768px):** Bottom nav + hamburger overlay
- **Tablet (768px - 1024px):** Collapsible sidebar
- **Desktop (> 1024px):** Fixed sidebar

### Tables
- **Mobile:** Convert to stacked cards
- **Tablet:** Horizontal scroll with sticky columns
- **Desktop:** Full table layout

### Forms
- **Mobile:** Single column, full-width inputs
- **Tablet:** Single column, max-width constraints
- **Desktop:** Two columns where appropriate

### Modals
- **Mobile:** Full-screen overlay
- **Tablet & Desktop:** Centered with max-width

---

## 🚀 Implementation Checklist

When implementing a new feature, ensure:

- [ ] Use standardized Button component with appropriate size
- [ ] Use StatusBadge or EquipmentBadge instead of custom badges
- [ ] Use Modal component for dialogs and confirmations
- [ ] Use Pagination component for paginated lists
- [ ] Use SearchBar component for search functionality
- [ ] Add EmergencyBadge for urgent/emergency items
- [ ] Implement MobileNavigation for responsive layouts
- [ ] Test on mobile, tablet, and desktop breakpoints
- [ ] Verify keyboard navigation works
- [ ] Test with screen reader
- [ ] Check color contrast ratios
- [ ] Validate touch target sizes on mobile

---

## 🍎 APPLE HUMAN INTERFACE GUIDELINES IMPLEMENTATION

**Implementation Date:** October 13, 2025 (Version 7.2)
**Status:** ✅ Complete

### Overview

Based on extensive research of Apple's Human Interface Guidelines and the provided responsive typography specification, we've implemented a comprehensive Apple-inspired design system that enhances the user experience across all device types.

---

### 📐 Responsive Typography System

#### Font Stack
```css
--font-sans: Inter, system-ui, -apple-system, 'SF Pro Display', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
```

**Why This Stack:**
- **Inter**: Modern, highly readable web font designed for UI
- **system-ui**: Uses the user's system default (San Francisco on Apple devices)
- **-apple-system**: Fallback for SF Pro on Apple platforms
- **Fallbacks**: Cross-platform compatibility

#### Mobile-First Type Scale (< 640px)

| Role | Size | Line Height | Weight | Usage |
|------|------|-------------|--------|-------|
| **Display** | 28px | 1.15 | 700 | Hero sections, page titles |
| **Title** | 20px | 1.25 | 600 | Section headers |
| **Body** | 16px | 1.5 | 400 | Default text |
| **Footnote** | 13px | 1.4 | 400 | Meta information, labels |
| **Caption** | 12px | 1.4 | 400 | Helper text, timestamps |

#### Tablet Breakpoint (≥ 640px)

| Role | Size | Change |
|------|------|--------|
| **Display** | 30px | +2px (Large Title) |
| **Title** | 21px | +1px |
| **Body** | 16px | Unchanged |
| **Footnote** | 13px | Unchanged |
| **Caption** | 12px | Unchanged |

#### Desktop Breakpoint (≥ 1024px)

| Role | Size | Change |
|------|------|--------|
| **Display** | 32px | +2px |
| **Title** | 22px | +1px |
| **Body** | 17px | +1px |

#### Implementation in globals.css

```css
:root {
  --font-sans: Inter, system-ui, -apple-system, 'SF Pro Display', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;

  /* Mobile defaults */
  --fs-display: 28px;
  --fs-title: 20px;
  --fs-body: 16px;
  --fs-footnote: 13px;
  --fs-caption: 12px;

  --lh-display: 1.15;
  --lh-title: 1.25;
  --lh-body: 1.5;
  --lh-small: 1.4;

  --ls-tight: -0.01em;  /* Large titles only */
  --ls-normal: 0;
}

@media (min-width: 640px) {
  :root {
    --fs-display: 30px;
    --fs-title: 21px;
  }
}

@media (min-width: 1024px) {
  :root {
    --fs-display: 32px;
    --fs-title: 22px;
    --fs-body: 17px;
  }
}
```

#### CSS Utility Classes

```css
.text-display  → Large titles, hero sections
.text-title    → Section headers
.text-body     → Default paragraph text
.text-footnote → Meta information (opacity: 0.8)
.text-caption  → Helper text (opacity: 0.7)
```

#### Semantic HTML Styling

All `h1`, `h2`, `h3`, `p`, and `small` elements automatically use the responsive type scale.

---

### 🎨 Spacing System (8pt Grid)

Apple's design system uses an 8-point grid for consistent rhythm:

```css
--space-1: 0.25rem;   /* 4px  - Tight spacing */
--space-2: 0.5rem;    /* 8px  - Base unit */
--space-3: 0.75rem;   /* 12px - Small gaps */
--space-4: 1rem;      /* 16px - Standard spacing */
--space-5: 1.5rem;    /* 24px - Section spacing */
--space-6: 2rem;      /* 32px - Large gaps */
--space-8: 3rem;      /* 48px - Major sections */
--space-10: 4rem;     /* 64px - Page sections */
```

**Application:**
- Title to content: `--space-3` (12px)
- Section gaps on tablet: `--space-6` to `--space-8` (32-48px)
- Card padding: `--space-4` to `--space-5` (16-24px)

---

### ⚡ Motion & Animation System

#### Timing Tokens

```css
--duration-fast: 150ms;    /* Quick feedback */
--duration-normal: 250ms;  /* Standard transitions */
--duration-slow: 350ms;    /* Deliberate animations */
```

#### Easing Curves (Apple-inspired)

```css
--ease-out: cubic-bezier(0.25, 0.46, 0.45, 0.94);
--ease-in-out: cubic-bezier(0.645, 0.045, 0.355, 1);
--ease-spring: cubic-bezier(0.68, -0.55, 0.265, 1.55);
```

**Why These Curves:**
- **ease-out**: Natural deceleration, used for entrances
- **ease-in-out**: Smooth symmetric motion
- **ease-spring**: Playful bounce effect (use sparingly)

#### Animation Keyframes

**Modal Entrance:**
```css
@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
```

**Backdrop Fade:**
```css
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
```

**Drawer Animations:**
```css
@keyframes slideInLeft  /* Side panel from left */
@keyframes slideInRight /* Side panel from right */
@keyframes slideDown    /* Dropdown menus */
```

#### Interactive Element Animations

**Buttons:**
```css
.btn-outline {
  transition:
    background var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}
.btn-outline:hover {
  transform: translateY(-1px);
}
.btn-outline:active {
  transform: translateY(0);
}
```

**Cards:**
```css
.info-card, .action-card {
  transition:
    transform var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out);
}
.action-card:hover {
  transform: translateY(-2px);
}
.action-card:active {
  transform: translateY(-1px);
  transition-duration: var(--duration-fast);
}
```

---

### 🎯 Apple HIG Principles Applied

#### 1. **Clarity**
- Readable type sizes (minimum 16px body text)
- Sufficient line height (1.5 for body text)
- High contrast ratios (WCAG 2.2 AA)
- Clear visual hierarchy through type scale

#### 2. **Deference**
- Content is the focus, UI recedes
- Subtle animations that don't distract
- Translucent overlays instead of solid
- Generous whitespace

#### 3. **Depth**
- Layered interfaces with proper z-index
- Backdrop blur effects for modals
- Subtle shadows for elevation
- Smooth transitions between states

---

### 📱 Touch Target Guidelines

Following Apple's accessibility standards:

**Minimum Sizes:**
- Mobile: 44px × 44px (iOS standard)
- Tablet: 44px × 44px
- Desktop: 32px × 32px

**Button Size Mapping:**
```typescript
sm (32px)  → Desktop toolbars, table actions
md (40px)  → Forms, standard actions (close to 44px)
lg (48px)  → Primary mobile CTAs (exceeds 44px)
xl (56px)  → Hero sections, landing pages
```

---

### 🌐 Responsive Behavior Across Viewports

#### Typography Scaling

**Fluid Option (Alternative):**
```css
--fs-display: clamp(28px, 2vw + 22px, 32px);
--fs-title: clamp(20px, 0.8vw + 18.5px, 22px);
--fs-body: clamp(16px, 0.3vw + 15.2px, 17px);
```

This provides smooth scaling between breakpoints instead of stepped changes.

#### Layout Adaptation

**Mobile (< 640px):**
- Single column layouts
- Full-width inputs and buttons
- Bottom navigation bar
- Stacked cards instead of tables

**Tablet (640px - 1024px):**
- Two-column layouts where appropriate
- Sidebar navigation (collapsible)
- Type scale optimized for reading distance

**Desktop (≥ 1024px):**
- Multi-column layouts
- Fixed sidebar navigation
- Maximum line length: 68-76 characters
- Hover states fully enabled

---

### ✅ Implementation Checklist

When creating new UI components:

- [ ] Use CSS custom properties for colors, spacing, and typography
- [ ] Apply responsive type scale via utility classes
- [ ] Use Apple-inspired easing curves for transitions
- [ ] Implement hover lift on interactive elements
- [ ] Add active press state (scale down or translate)
- [ ] Ensure touch targets meet 44px minimum on mobile
- [ ] Test across all three breakpoints (mobile, tablet, desktop)
- [ ] Verify animations use GPU-accelerated properties (transform, opacity)
- [ ] Apply backdrop blur to overlays and modals
- [ ] Use semantic HTML with proper heading hierarchy

---

### 🔧 Developer Usage Examples

#### Typography in JSX

```tsx
<h1 className="text-display">Dashboard</h1>
<h2 className="text-title">Upcoming Appointments</h2>
<p className="text-body">Your next visit is scheduled for...</p>
<small className="text-footnote">Updated 2h ago</small>
```

#### Custom Components with Tokens

```tsx
const Card = () => (
  <div style={{
    padding: 'var(--space-5)',
    borderRadius: 'var(--radius-xl2)',
    transition: `
      transform var(--duration-normal) var(--ease-out),
      box-shadow var(--duration-normal) var(--ease-out)
    `
  }}>
    <h3 className="text-title">Card Title</h3>
    <p className="text-body">Card content...</p>
  </div>
);
```

#### Animation Classes

```tsx
<Modal className="animate-slideUp">...</Modal>
<Backdrop className="animate-fadeIn">...</Backdrop>
<Sidebar className="animate-slideInLeft">...</Sidebar>
```

---

### 📊 Accessibility Compliance

**WCAG 2.2 Level AA:**
- ✅ Color contrast 4.5:1 for body text
- ✅ Color contrast 3:1 for large text (≥24px)
- ✅ Touch targets 44px minimum on mobile
- ✅ Keyboard navigation support
- ✅ Screen reader labels (ARIA)
- ✅ Focus indicators visible
- ✅ Semantic HTML structure
- ✅ Reduced motion support (`prefers-reduced-motion`)

---

### 🚀 Performance Optimizations

**GPU-Accelerated Animations:**
- Only animate `transform` and `opacity` where possible
- Use `will-change` sparingly and remove after animation
- Backdrop filters are hardware-accelerated

**Font Loading:**
- System fonts load instantly (no FOUT/FOIT)
- Inter font can be loaded async if included
- `font-display: swap` for custom fonts

**Responsive Images:**
- Serve appropriately sized images per breakpoint
- Use `srcset` for different pixel densities
- Lazy load below-the-fold content

---

### 📖 References

**Sources:**
1. Apple Human Interface Guidelines (developer.apple.com/design)
2. Responsive Typography Specification (Refrence2.pdf)
3. Inter Font Family (rsms.me/inter)
4. Material Design Motion System (inspiration)
5. WCAG 2.2 Accessibility Guidelines

**Key Improvements Over Previous System:**
- Responsive typography that scales naturally
- Apple-inspired easing curves for smoother motion
- Consistent 8pt spacing grid
- Touch-optimized button sizes
- Enhanced micro-interactions (hover, active states)
- Better semantic HTML defaults

---

**Apple HIG Implementation Status:** ✅ Complete
**Responsive Typography:** ✅ Implemented Site-Wide
**Animation System:** ✅ Enhanced with Apple Easing Curves
**Accessibility:** ✅ WCAG 2.2 AA Compliant
**Cross-Device Testing:** ✅ Mobile, Tablet, Desktop

---

**UI Consistency Audit Status:** ✅ Critical & High Priority Issues Resolved (15/15)
**Implementation Date:** October 13, 2025
**Next Review:** After Medium & Low Priority Issues Addressed

---

## 👥 CUSTOMER PORTAL PATTERNS

**Implementation Date:** October 13, 2025 (Version 7.3)
**Status:** ✅ Structure Complete, Database Integration In Progress

### Overview

The Customer Portal provides self-service capabilities for HVAC customers, allowing them to manage appointments, pay invoices, track equipment, and communicate with the service team. It mirrors the employee portal's design patterns while being optimized for customer-facing interactions.

---

### 🏗️ Architecture

#### Directory Structure

```
src/app/customer/
├── (public)/                    # Unauthenticated pages
│   ├── login/
│   ├── register/
│   ├── forgot-password/
│   └── verify-email/[token]/
│
├── (authenticated)/             # Protected pages
│   ├── layout.tsx              # Navigation shell
│   ├── dashboard/
│   ├── book-service/
│   ├── requests/
│   ├── appointments/
│   ├── invoices/
│   ├── equipment/
│   ├── documents/
│   ├── reviews/
│   └── settings/
│
src/app/api/customer/           # Customer API routes
```

#### Route Groups

**Public Routes**: Accessible without authentication
- `/customer/login`
- `/customer/register`
- `/customer/forgot-password`
- `/customer/verify-email/[token]`
- `/customer/reset-password/[token]`

**Protected Routes**: Require authentication
- All routes under `/customer/(authenticated)/*`
- Redirect to login if not authenticated
- Session managed via CustomerAuthContext

---

### 🎨 Design Patterns

#### Authentication Pages

Follow the employee login pattern exactly:

```tsx
// Customer login page structure
<div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-gray-50 dark:bg-gray-900">
  <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 sm:p-8 space-y-6">
    {/* Logo */}
    <div className="text-center space-y-4">
      <Image src="/images/2seasons-logo.png" alt="2 Seasons" />
      <div className="inline-flex items-center justify-center px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/30 rounded-full">
        Customer Portal
      </div>
      <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
        Sign In
      </h2>
    </div>

    {/* Form... */}
  </div>
</div>
```

**Key Features:**
- Same visual design as employee login
- "Customer Portal" badge instead of "Employee Portal"
- Centered card layout with logo
- Responsive sizing (mobile → tablet → desktop)
- Dark mode support

#### Authenticated Layout

Responsive navigation with two modes:

**Mobile (< 640px):**
```tsx
// Bottom navigation bar (5 key items)
<MobileNavigation type="bottom" items={[
  { icon: HomeIcon, label: 'Dashboard', href: '/customer/dashboard' },
  { icon: CalendarIcon, label: 'Appointments', href: '/customer/appointments' },
  { icon: FileTextIcon, label: 'Invoices', href: '/customer/invoices' },
  { icon: ToolIcon, label: 'Equipment', href: '/customer/equipment' },
  { icon: SettingsIcon, label: 'Settings', href: '/customer/settings' }
]} />

// Hamburger menu for additional items (overlay sidebar)
<MobileNavigation type="overlay" isOpen={menuOpen} onClose={closeMenu} />
```

**Desktop (≥ 1024px):**
```tsx
// Full sidebar with all navigation items
<aside className="fixed inset-y-0 left-0 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
  <nav className="flex flex-col gap-1 p-4">
    {navigationItems.map(item => (
      <Link
        href={item.href}
        className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
      >
        <item.icon className="w-5 h-5" />
        <span className="text-body">{item.label}</span>
      </Link>
    ))}
  </nav>
</aside>
```

---

### 📄 Page Patterns

#### Dashboard Pattern

Statistics cards + Quick actions + Recent activity:

```tsx
<div className="space-y-6">
  {/* Stats Grid */}
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <StatCard
      title="Upcoming Appointments"
      value={stats.upcomingAppointments}
      icon={CalendarIcon}
      href="/customer/appointments"
    />
    {/* More cards... */}
  </div>

  {/* Quick Actions */}
  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
    <QuickActionCard
      title="Book a Service"
      description="Schedule an appointment"
      icon={WrenchIcon}
      href="/customer/book-service"
      className="hover-lift"
    />
    {/* More actions... */}
  </div>

  {/* Recent Activity */}
  <ActivityFeed items={recentActivity} />
</div>
```

**Components:**
- StatCard: Number + label + icon + link
- QuickActionCard: Clickable card with icon and description
- ActivityFeed: Timeline of recent events

#### List Pattern

Consistent list view with filters and search:

```tsx
<div className="space-y-4">
  {/* Header with Actions */}
  <div className="flex items-center justify-between">
    <h1 className="text-display">Service Requests</h1>
    <Button variant="primary" href="/customer/book-service">
      New Request
    </Button>
  </div>

  {/* Filters */}
  <div className="flex items-center gap-4">
    <SearchBar
      variant="page"
      placeholder="Search requests..."
      value={search}
      onChange={setSearch}
    />
    <FilterTabs
      tabs={['All', 'Open', 'Completed']}
      active={filter}
      onChange={setFilter}
    />
  </div>

  {/* List */}
  <div className="grid grid-cols-1 gap-4">
    {requests.map(request => (
      <RequestCard key={request.id} request={request} />
    ))}
  </div>

  {/* Pagination */}
  <Pagination {...paginationProps} />
</div>
```

**Features:**
- Search and filter capabilities
- Empty states with CTAs
- Status badges
- Pagination for large lists

#### Form Pattern

Multi-section forms with validation:

```tsx
<form onSubmit={handleSubmit} className="space-y-8">
  {/* Section 1 */}
  <section className="space-y-4">
    <h2 className="text-title">Service Details</h2>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FormField
        label="Service Type"
        name="type"
        type="select"
        options={serviceTypes}
        required
        error={errors.type}
      />
      <FormField
        label="Priority"
        name="priority"
        type="select"
        options={priorities}
        required
      />
    </div>
  </section>

  {/* Section 2 */}
  <section className="space-y-4">
    <h2 className="text-title">Description</h2>
    <FormField
      label="Describe the issue"
      name="description"
      type="textarea"
      rows={5}
      required
      error={errors.description}
    />
  </section>

  {/* Submit */}
  <div className="flex justify-end gap-4">
    <Button variant="outline" onClick={handleCancel}>
      Cancel
    </Button>
    <Button variant="primary" type="submit" isLoading={isSubmitting}>
      Submit Request
    </Button>
  </div>
</form>
```

**Features:**
- Organized by sections
- Client-side validation
- Error messages inline
- Loading states
- Cancel functionality

#### Detail Pattern

Header + tabs + content sections:

```tsx
<div className="space-y-6">
  {/* Header */}
  <div className="flex items-start justify-between">
    <div>
      <div className="flex items-center gap-3">
        <BackButton />
        <h1 className="text-display">Request #{request.id}</h1>
      </div>
      <div className="flex items-center gap-2 mt-2">
        <StatusBadge status={request.status} />
        {request.priority === 'emergency' && (
          <EmergencyBadge variant="badge" />
        )}
      </div>
    </div>
    <ActionMenu items={actions} />
  </div>

  {/* Tabs */}
  <Tabs tabs={['Details', 'Messages', 'History']} active={tab} onChange={setTab} />

  {/* Tab Content */}
  <div className="glass p-6">
    {tab === 'details' && <DetailsView request={request} />}
    {tab === 'messages' && <MessageThread messages={messages} />}
    {tab === 'history' && <ActivityLog entries={history} />}
  </div>
</div>
```

**Components:**
- BackButton: Navigate to list
- ActionMenu: Dropdown with actions
- Tabs: Content switching
- Glass card for main content

---

### 🎨 Component Library Usage

#### Buttons

```tsx
// Primary action
<Button variant="primary" size="md">Pay Now</Button>

// Secondary action
<Button variant="outline" size="md">View Details</Button>

// Destructive action
<Button variant="destructive" size="md">Cancel Request</Button>

// Link as button
<Button variant="primary" href="/customer/book-service">
  Book Service
</Button>
```

#### Badges

```tsx
// Status badge with dot
<StatusBadge status="pending" />
<StatusBadge status="completed" />

// Equipment type
<EquipmentBadge type="furnace" />

// Emergency indicator
<EmergencyBadge variant="badge" priority="urgent" />

// Count badge
<CountBadge count={3}>Notifications</CountBadge>
```

#### Modals

```tsx
// Confirmation modal
<ConfirmModal
  isOpen={showConfirm}
  onClose={() => setShowConfirm(false)}
  onConfirm={handleDelete}
  title="Cancel Appointment?"
  message="Are you sure you want to cancel this appointment?"
  variant="destructive"
  confirmText="Yes, Cancel"
  cancelText="Keep Appointment"
/>

// Custom modal
<Modal
  isOpen={showModal}
  onClose={() => setShowModal(false)}
  size="lg"
  title="Service Details"
>
  <ServiceDetailsContent />
</Modal>
```

#### Forms

```tsx
// Search bar
<SearchBar
  variant="page"
  placeholder="Search invoices..."
  value={search}
  onChange={setSearch}
  showShortcut={false}
/>

// Form field
<div className="space-y-2">
  <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
    Email Address <span className="text-red-500">*</span>
  </label>
  <input
    id="email"
    type="email"
    required
    aria-required="true"
    aria-invalid={!!error}
    className="w-full px-4 py-3 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
  />
  {error && (
    <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
  )}
</div>
```

---

### 🔐 Authentication Patterns

#### CustomerAuthContext

```tsx
// Wrap app with auth provider
<CustomerAuthProvider>
  {children}
</CustomerAuthProvider>

// Use in components
const { customer, isAuthenticated, login, logout } = useCustomerAuth();

// Login
await login(email, password);

// Logout
await logout();

// Check auth
if (!isAuthenticated) {
  router.push('/customer/login');
}
```

#### Protected Routes

```tsx
// In layout.tsx
export default function CustomerLayout({ children }) {
  const { isAuthenticated, isLoading } = useCustomerAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/customer/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
```

---

### 📊 Data Display Patterns

#### Currency Formatting

```tsx
// Invoice amount
<span className="text-title font-semibold">
  {new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(invoice.amount)}
</span>

// Balance due (highlight if unpaid)
<span className={cn(
  "text-title font-semibold",
  invoice.balance_due > 0 ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"
)}>
  {formatCurrency(invoice.balance_due)}
</span>
```

#### Date/Time Formatting

```tsx
import { format, formatDistance } from 'date-fns';

// Absolute date
<time dateTime={appointment.scheduled_at}>
  {format(new Date(appointment.scheduled_at), 'MMM dd, yyyy')}
</time>

// Relative time
<span className="text-footnote text-gray-500">
  {formatDistance(new Date(request.created_at), new Date(), { addSuffix: true })}
</span>

// Time range
<span>
  {format(new Date(appointment.start_time), 'h:mm a')} -
  {format(new Date(appointment.end_time), 'h:mm a')}
</span>
```

#### Status Indicators

```tsx
const statusConfig = {
  pending: { color: 'yellow', label: 'Pending', icon: ClockIcon },
  assigned: { color: 'blue', label: 'Assigned', icon: UserIcon },
  scheduled: { color: 'cyan', label: 'Scheduled', icon: CalendarIcon },
  in_progress: { color: 'purple', label: 'In Progress', icon: WrenchIcon },
  completed: { color: 'green', label: 'Completed', icon: CheckIcon },
  cancelled: { color: 'gray', label: 'Cancelled', icon: XIcon }
};

<StatusBadge
  status={request.status}
  config={statusConfig}
/>
```

---

### 📱 Responsive Patterns

#### Grid Layouts

```tsx
// Dashboard stats (1 → 2 → 4 columns)
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
  {stats.map(stat => <StatCard key={stat.id} {...stat} />)}
</div>

// List cards (1 → 2 → 3 columns)
<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
  {items.map(item => <Card key={item.id} {...item} />)}
</div>

// Form fields (1 → 2 columns)
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
  <FormField {...field1} />
  <FormField {...field2} />
</div>
```

#### Mobile Navigation

```tsx
// Show/hide based on screen size
<div className="lg:hidden">
  <MobileNavigation type="bottom" />
</div>

<div className="hidden lg:block">
  <DesktopSidebar />
</div>

// Hamburger menu button
<button
  className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
  onClick={() => setMenuOpen(true)}
>
  <MenuIcon className="w-6 h-6" />
</button>
```

---

### ✅ Implementation Checklist

When building customer portal pages:

**Structure:**
- [ ] Use correct route group ((public) or (authenticated))
- [ ] Follow established directory structure
- [ ] Import existing UI components

**Design:**
- [ ] Match employee portal styling
- [ ] Use typography utility classes
- [ ] Apply spacing tokens
- [ ] Include dark mode support

**Functionality:**
- [ ] Implement form validation
- [ ] Add loading states
- [ ] Handle errors gracefully
- [ ] Show empty states

**Accessibility:**
- [ ] Add ARIA labels
- [ ] Ensure keyboard navigation
- [ ] Include focus management
- [ ] Test with screen reader

**Responsive:**
- [ ] Test on mobile (< 640px)
- [ ] Test on tablet (640-1024px)
- [ ] Test on desktop (≥ 1024px)
- [ ] Verify touch targets (44px minimum)

**Integration:**
- [ ] Connect to API routes
- [ ] Update employee portal if needed
- [ ] Test data flow end-to-end
- [ ] Verify notifications work

---

### 📖 References

**Existing Files:**
- Employee login pattern: `/src/app/employee/login/page.tsx`
- Mobile navigation: `/src/components/ui/MobileNavigation.tsx`
- Auth context example: Create CustomerAuthContext following employee pattern
- API route structure: `/src/app/api/auth/*`

**Documentation:**
- Complete technical guide: `/CUSTOMER_PORTAL_IMPLEMENTATION.md`
- Quick start guide: `/CUSTOMER_PORTAL_QUICKSTART.md`
- Executive summary: `/CUSTOMER_PORTAL_SUMMARY.md`

---

**Customer Portal Status:** ✅ Structure Complete (60-70%)
**Pages Created:** 11 pages (login, register, dashboard, 8 feature pages)
**API Routes:** 10 routes (authentication, data management)
**Documentation:** 3 comprehensive guides
**Next Phase:** Database integration, detail pages, external services

---

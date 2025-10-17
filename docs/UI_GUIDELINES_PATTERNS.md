# UI GUIDELINES - PATTERNS (Part 3 of 3)
# T2 Seasons HVAC Business Management System

**Version:** 1.0.0
**Last Updated:** October 13, 2025
**Tech Stack:** Next.js 15.5.4 + React 19 + TypeScript + Tailwind CSS 4.1

---

## 📚 Related Documentation

This document is **Part 3 of 3** in the UI Guidelines series:

- **Part 1: [FOUNDATIONS](./UI_GUIDELINES_FOUNDATIONS.md)** - Design philosophy, colors, typography, spacing
- **Part 2: [COMPONENTS](./UI_GUIDELINES_COMPONENTS.md)** - Component library specifications
- **Part 3: PATTERNS** (this document) - Interaction patterns, accessibility, module-specific patterns

**Apple HIG Implementation References:**
- **[APPLE_HIG_REFERENCE.md](./APPLE_HIG_REFERENCE.md)** - Complete Apple Human Interface Guidelines reference, core principles, dark mode, accessibility
- **[APPLE_COMPONENT_SPECS.md](./APPLE_COMPONENT_SPECS.md)** - Detailed component sizing, search bars, dropdowns, animations, letter spacing

---

## 📋 Table of Contents

1. [Interaction Patterns](#interaction-patterns)
2. [Form Validation Rules](#form-validation-rules)
3. [Responsive Design Breakpoints](#responsive-design-breakpoints)
4. [Animation & Transition Standards](#animation--transition-standards)
5. [Accessibility Requirements](#accessibility-requirements)
6. [Icon System](#icon-system)
7. [Module-Specific Patterns](#module-specific-patterns)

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

<!-- Live regions (for dynamic updates) -->
<div role="status" aria-live="polite" aria-atomic="true">
  <!-- Announcements appear here -->
  Booking created successfully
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

---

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

### Mobile Patterns

#### Bottom Navigation (Mobile)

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

## 🔗 Cross-References

Navigate the complete UI Guidelines series:

- **Previous: [Part 2 - COMPONENTS ←](./UI_GUIDELINES_COMPONENTS.md)**
  - Complete component library
  - Buttons, forms, tables, modals, alerts

- **Start: [Part 1 - FOUNDATIONS ←](./UI_GUIDELINES_FOUNDATIONS.md)**
  - Design philosophy
  - Color system and typography

---

**Document Version:** 1.0.0
**Last Updated:** October 13, 2025
**Maintainer:** Development Team
**Review Cycle:** Update after any significant UI changes

---

*This is a living document. All team members are responsible for keeping it up to date.*

# 2 Seasons Heating & Cooling - UI Guidelines

## Overview

This document defines the UI/UX standards, patterns, and best practices for the 2 Seasons Heating & Cooling application. Follow these guidelines to ensure consistency across the entire application.

---

## Table of Contents

1. [Brand Identity](#brand-identity)
2. [Design System](#design-system)
3. [Component Patterns](#component-patterns)
4. [Layout & Spacing](#layout--spacing)
5. [Typography](#typography)
6. [Color Usage](#color-usage)
7. [Forms & Input](#forms--input)
8. [Navigation](#navigation)
9. [Modals & Overlays](#modals--overlays)
10. [Data Display](#data-display)
11. [Responsive Design](#responsive-design)
12. [Accessibility](#accessibility)
13. [Animation & Transitions](#animation--transitions)
14. [Error Handling](#error-handling)

---

## Brand Identity

### Company Information

Always use the centralized `COMPANY_INFO` constant from `/src/lib/company-info.ts`:

```typescript
import { COMPANY_INFO } from '@/lib/company-info';

// Usage
<h1>{COMPANY_INFO.name}</h1> // "2 Seasons Heating & Cooling"
<p>{COMPANY_INFO.tagline}</p> // "Comfort All Year Round"
```

### Logo Usage

- **Primary Logo**: `/images/2seasons-logo.png`
- **Minimum Size**: 120px width
- **Clear Space**: Maintain 20px padding around logo
- **Background**: Works on light and dark backgrounds

**Example:**
```tsx
<img
  src={COMPANY_INFO.logo}
  alt={COMPANY_INFO.name}
  className="h-12"
/>
```

### Brand Colors

```typescript
primaryColor: '#3B82F6'    // Blue - Primary actions, links
secondaryColor: '#F97316'  // Orange - Heating/Emergency
```

**Usage:**
- Use `primaryColor` for CTAs, active states, focus indicators
- Use `secondaryColor` for heating-related features, emergency notices
- Maintain WCAG AA contrast ratios (4.5:1 for text)

---

## Design System

### Tailwind CSS

We use Tailwind CSS v4 for styling. Prefer utility classes over custom CSS.

**Standard Classes:**
```css
/* Buttons */
.btn-primary = "px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
.btn-secondary = "px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
.btn-danger = "px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"

/* Cards */
.card = "bg-white rounded-lg shadow-sm border border-gray-200 p-6"
.card-interactive = "bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
```

### Glass Morphism

Used for modals and overlays to create depth:

```tsx
<div className="bg-white/90 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl">
  {/* Content */}
</div>
```

---

## Component Patterns

### Buttons

**Primary Button:**
```tsx
<button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
  Click Me
</button>
```

**Icon Button:**
```tsx
<button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
  <Icon className="h-5 w-5 text-gray-600" />
</button>
```

**Loading State:**
```tsx
<button disabled className="px-4 py-2 bg-blue-600 text-white rounded-lg opacity-50 cursor-not-allowed">
  <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
  Loading...
</button>
```

### Cards

**Standard Card:**
```tsx
<div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
  <h3 className="text-lg font-semibold text-gray-900 mb-2">Title</h3>
  <p className="text-gray-600">Description</p>
</div>
```

**Stat Card:**
```tsx
<div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
  <dt className="text-sm font-medium text-gray-500">Total Revenue</dt>
  <dd className="mt-1 text-3xl font-semibold text-gray-900">$12,345</dd>
  <div className="mt-2 text-sm text-green-600">↑ 12% from last month</div>
</div>
```

### Badges & Tags

**Status Badges:**
```tsx
// Success
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
  Active
</span>

// Warning
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
  Pending
</span>

// Error
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
  Failed
</span>
```

---

## Layout & Spacing

### Spacing Scale

Follow the Tailwind spacing scale (4px increments):

```
p-2  = 8px    // Tight spacing
p-3  = 12px   // Compact spacing
p-4  = 16px   // Standard spacing
p-6  = 24px   // Comfortable spacing
p-8  = 32px   // Loose spacing
p-12 = 48px   // Section spacing
```

### Page Layout

**Standard Page Structure:**
```tsx
<div className="p-8 max-w-7xl mx-auto">
  {/* Page Header */}
  <div className="mb-8">
    <h1 className="text-3xl font-bold text-gray-900">Page Title</h1>
    <p className="text-gray-600 mt-2">Page description</p>
  </div>

  {/* Page Content */}
  <div className="space-y-6">
    {/* Content sections */}
  </div>
</div>
```

### Grid Layouts

**Responsive Grid:**
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  {items.map(item => (
    <Card key={item.id} {...item} />
  ))}
</div>
```

---

## Typography

### Font Stack

```css
font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif
```

### Heading Hierarchy

```tsx
<h1 className="text-3xl font-bold text-gray-900">    // Page Title
<h2 className="text-2xl font-semibold text-gray-900"> // Section Title
<h3 className="text-lg font-semibold text-gray-900">  // Subsection Title
<h4 className="text-base font-medium text-gray-900">  // Card Title
```

### Body Text

```tsx
<p className="text-base text-gray-700">     // Standard body text
<p className="text-sm text-gray-600">      // Secondary text
<p className="text-xs text-gray-500">      // Caption / metadata
```

### Text Emphasis

```tsx
<strong className="font-semibold text-gray-900">  // Bold
<em className="italic text-gray-700">             // Italic
<code className="px-1 py-0.5 bg-gray-100 rounded font-mono text-sm"> // Code
```

---

## Color Usage

### Semantic Colors

```css
/* Success */
bg-green-50, text-green-800, border-green-200

/* Warning */
bg-yellow-50, text-yellow-800, border-yellow-200

/* Error */
bg-red-50, text-red-800, border-red-200

/* Info */
bg-blue-50, text-blue-800, border-blue-200
```

### Status Colors

Map booking/invoice statuses to colors:

```typescript
const statusColors = {
  // Bookings
  scheduled: 'blue',
  in_progress: 'yellow',
  completed: 'green',
  cancelled: 'red',

  // Invoices
  draft: 'gray',
  pending: 'yellow',
  paid: 'green',
  overdue: 'red',

  // Employees
  active: 'green',
  inactive: 'gray',
  on_leave: 'yellow',
};
```

---

## Forms & Input

### Text Input

```tsx
<div className="space-y-2">
  <label className="block text-sm font-medium text-gray-700">
    Email Address
  </label>
  <input
    type="email"
    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
    placeholder="you@example.com"
  />
</div>
```

### Input with Error

```tsx
<div className="space-y-2">
  <label className="block text-sm font-medium text-gray-700">
    Email Address
  </label>
  <input
    type="email"
    className="w-full px-3 py-2 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
  />
  <p className="text-sm text-red-600">Please enter a valid email address</p>
</div>
```

### Select Dropdown

```tsx
<select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
  <option>Choose an option</option>
  <option value="1">Option 1</option>
  <option value="2">Option 2</option>
</select>
```

### Checkbox

```tsx
<label className="flex items-center gap-2 cursor-pointer">
  <input
    type="checkbox"
    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
  />
  <span className="text-sm text-gray-700">Remember me</span>
</label>
```

### Form Actions

```tsx
<div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
  <button
    type="button"
    className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
  >
    Cancel
  </button>
  <button
    type="submit"
    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
  >
    Save Changes
  </button>
</div>
```

---

## Navigation

### Top Navigation

**Employee Header:**
- Sticky position
- Glass morphism effect
- Company logo (left)
- Navigation links (center)
- User menu (right)
- Command palette trigger (⌘K)

### Sidebar Navigation

**Active Link:**
```tsx
<a className="flex items-center gap-3 px-3 py-2 rounded-lg bg-blue-50 text-blue-600 font-medium">
  <Icon className="h-5 w-5" />
  Dashboard
</a>
```

**Inactive Link:**
```tsx
<a className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors">
  <Icon className="h-5 w-5" />
  Customers
</a>
```

### Breadcrumbs

```tsx
<nav className="flex items-center gap-2 text-sm">
  <a href="/employee/dashboard" className="text-gray-500 hover:text-gray-700">
    Dashboard
  </a>
  <ChevronRightIcon className="h-4 w-4 text-gray-400" />
  <a href="/employee/customers" className="text-gray-500 hover:text-gray-700">
    Customers
  </a>
  <ChevronRightIcon className="h-4 w-4 text-gray-400" />
  <span className="text-gray-900 font-medium">John Doe</span>
</nav>
```

---

## Modals & Overlays

### Modal Structure

```tsx
<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
  {/* Backdrop */}
  <div
    className="fixed inset-0 bg-black/50 backdrop-blur-sm"
    onClick={onClose}
  />

  {/* Modal */}
  <div
    className="relative w-full max-w-2xl bg-white rounded-lg shadow-2xl overflow-hidden"
    onClick={(e) => e.stopPropagation()}
  >
    {/* Header */}
    <div className="px-6 py-4 border-b border-gray-200">
      <h2 className="text-xl font-semibold text-gray-900">Modal Title</h2>
    </div>

    {/* Content */}
    <div className="px-6 py-4">
      {/* Modal content */}
    </div>

    {/* Footer */}
    <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
      <button onClick={onClose} className="btn-secondary">Cancel</button>
      <button onClick={onSave} className="btn-primary">Save</button>
    </div>
  </div>
</div>
```

### Toast Notifications

```tsx
// Success
<div className="fixed bottom-4 right-4 bg-green-50 border border-green-200 rounded-lg p-4 shadow-lg">
  <div className="flex items-center gap-3">
    <CheckCircleIcon className="h-5 w-5 text-green-600" />
    <p className="text-green-800 font-medium">Changes saved successfully!</p>
  </div>
</div>

// Error
<div className="fixed bottom-4 right-4 bg-red-50 border border-red-200 rounded-lg p-4 shadow-lg">
  <div className="flex items-center gap-3">
    <XCircleIcon className="h-5 w-5 text-red-600" />
    <p className="text-red-800 font-medium">An error occurred</p>
  </div>
</div>
```

---

## Data Display

### Tables

```tsx
<div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
  <table className="min-w-full divide-y divide-gray-200">
    <thead className="bg-gray-50">
      <tr>
        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
          Name
        </th>
        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
          Email
        </th>
        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
          Actions
        </th>
      </tr>
    </thead>
    <tbody className="bg-white divide-y divide-gray-200">
      <tr className="hover:bg-gray-50">
        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
          John Doe
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
          john@example.com
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
          <button className="text-blue-600 hover:text-blue-800">Edit</button>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

### Empty States

```tsx
<div className="text-center py-12">
  <InboxIcon className="mx-auto h-12 w-12 text-gray-400" />
  <h3 className="mt-2 text-sm font-medium text-gray-900">No customers</h3>
  <p className="mt-1 text-sm text-gray-500">Get started by creating a new customer.</p>
  <div className="mt-6">
    <button className="btn-primary">
      <PlusIcon className="h-4 w-4 mr-2" />
      New Customer
    </button>
  </div>
</div>
```

### Loading States

```tsx
// Skeleton Loading
<div className="animate-pulse space-y-4">
  <div className="h-8 bg-gray-200 rounded w-1/4"></div>
  <div className="h-64 bg-gray-200 rounded"></div>
</div>

// Spinner
<div className="flex items-center justify-center py-12">
  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
</div>
```

---

## Responsive Design

### Breakpoints

```css
sm:  640px  /* Mobile landscape */
md:  768px  /* Tablet */
lg:  1024px /* Desktop */
xl:  1280px /* Large desktop */
2xl: 1536px /* Extra large desktop */
```

### Mobile-First Approach

Always design for mobile first, then enhance for larger screens:

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {/* 1 column on mobile, 2 on tablet, 3 on desktop */}
</div>

<div className="text-base md:text-lg lg:text-xl">
  {/* Scales up on larger screens */}
</div>
```

### Hidden/Visible Breakpoints

```tsx
<div className="hidden md:block">
  {/* Only visible on tablet and up */}
</div>

<div className="block md:hidden">
  {/* Only visible on mobile */}
</div>
```

---

## Accessibility

### ARIA Labels

Always provide accessible labels:

```tsx
<button aria-label="Close modal">
  <XMarkIcon className="h-5 w-5" />
</button>

<input
  type="search"
  aria-label="Search customers"
  placeholder="Search..."
/>
```

### Keyboard Navigation

- All interactive elements must be keyboard accessible
- Use `tabIndex` appropriately
- Show focus indicators (`:focus-visible`)
- Support `Enter` and `Space` for custom buttons

### Focus Management

```tsx
// Visible focus ring
<button className="focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
  Click Me
</button>

// Skip to content link
<a
  href="#main-content"
  className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 bg-blue-600 text-white px-4 py-2 rounded"
>
  Skip to content
</a>
```

### Screen Reader Support

```tsx
<span className="sr-only">Loading...</span>
<div className="animate-spin" aria-hidden="true" />
```

---

## Animation & Transitions

### Transition Durations

```css
transition-colors  // 150ms - color changes
transition-all     // 150ms - all properties
duration-300       // 300ms - medium animations
duration-500       // 500ms - slow animations
```

### Common Animations

```tsx
// Fade In
<div className="animate-fadeIn">Content</div>

// Slide In
<div className="animate-slideInRight">Content</div>

// Spin (loading)
<div className="animate-spin">⟳</div>

// Pulse (attention)
<div className="animate-pulse">New</div>
```

### Custom Animations

```tsx
// In tailwind.config.js
module.exports = {
  theme: {
    extend: {
      keyframes: {
        slideInRight: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
      },
      animation: {
        slideInRight: 'slideInRight 0.3s ease-out',
      },
    },
  },
};
```

---

## Error Handling

### Inline Errors

```tsx
<div className="space-y-2">
  <input
    className="w-full px-3 py-2 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500"
  />
  <p className="text-sm text-red-600 flex items-center gap-1">
    <ExclamationCircleIcon className="h-4 w-4" />
    This field is required
  </p>
</div>
```

### Error Banners

```tsx
<div className="bg-red-50 border border-red-200 rounded-lg p-4">
  <div className="flex items-start gap-3">
    <XCircleIcon className="h-5 w-5 text-red-600 flex-shrink-0" />
    <div>
      <h3 className="text-sm font-medium text-red-800">Error</h3>
      <p className="mt-1 text-sm text-red-700">
        There was a problem processing your request.
      </p>
    </div>
  </div>
</div>
```

### Error Pages

```tsx
<div className="min-h-screen flex items-center justify-center p-4">
  <div className="text-center">
    <h1 className="text-6xl font-bold text-gray-900">404</h1>
    <p className="mt-2 text-xl text-gray-600">Page not found</p>
    <p className="mt-2 text-gray-500">The page you're looking for doesn't exist.</p>
    <button
      onClick={() => router.push('/employee/dashboard')}
      className="mt-6 btn-primary"
    >
      Go to Dashboard
    </button>
  </div>
</div>
```

---

## Best Practices

### Do's

✅ Use centralized company info constants
✅ Follow mobile-first responsive design
✅ Provide loading and error states
✅ Include ARIA labels for accessibility
✅ Use semantic HTML elements
✅ Maintain consistent spacing (Tailwind scale)
✅ Show user feedback for actions (toasts, confirmations)
✅ Support keyboard navigation
✅ Use appropriate status colors
✅ Optimize images and assets

### Don'ts

❌ Hardcode company name or contact info
❌ Use inline styles (prefer Tailwind classes)
❌ Skip error handling
❌ Ignore mobile breakpoints
❌ Remove focus indicators
❌ Use non-semantic divs for everything
❌ Forget loading states
❌ Skip user confirmations for destructive actions
❌ Use low-contrast colors
❌ Ignore accessibility requirements

---

## Code Examples

### Complete Form Example

```tsx
export function CustomerForm({ onSubmit }: CustomerFormProps) {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      const formData = new FormData(e.target as HTMLFormElement);
      await onSubmit(formData);
    } catch (error: any) {
      setErrors({ general: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Error Banner */}
      {errors.general && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-800">{errors.general}</p>
        </div>
      )}

      {/* Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            First Name
          </label>
          <input
            type="text"
            name="firstName"
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Last Name
          </label>
          <input
            type="text"
            name="lastName"
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
        <button
          type="button"
          className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          disabled={loading}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          disabled={loading}
        >
          {loading ? 'Saving...' : 'Save Customer'}
        </button>
      </div>
    </form>
  );
}
```

---

## Resources

- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Heroicons](https://heroicons.com/) - Icon library
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [React Patterns](https://reactpatterns.com/)

---

## Changelog

- **2025-01-14**: Initial UI guidelines created
- Include company branding standards
- Document component patterns and best practices
- Add accessibility requirements

# UI GUIDELINES - COMPONENTS (Part 2 of 3)
# T2 Seasons HVAC Business Management System

**Version:** 1.0.0
**Last Updated:** October 13, 2025
**Tech Stack:** Next.js 15.5.4 + React 19 + TypeScript + Tailwind CSS 4.1

---

## 📚 Related Documentation

This document is **Part 2 of 3** in the UI Guidelines series:

- **Part 1: [FOUNDATIONS](./UI_GUIDELINES_FOUNDATIONS.md)** - Design philosophy, colors, typography, spacing
- **Part 2: COMPONENTS** (this document) - Component library specifications
- **Part 3: [PATTERNS](./UI_GUIDELINES_PATTERNS.md)** - Interaction patterns, accessibility, module-specific patterns

---

## 📋 Table of Contents

1. [Buttons](#buttons)
2. [Cards](#cards)
3. [Form Inputs](#form-inputs)
4. [Badges](#badges)
5. [Tables](#tables)
6. [Modals](#modals)
7. [Alerts & Toasts](#alerts--toasts)
8. [Loading States](#loading-states)
9. [Empty States](#empty-states)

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

#### Button Sizing Standards

| Size | Height | Context | Touch Target |
|------|--------|---------|--------------|
| **sm** | 32px | Table actions, compact toolbars | Desktop only |
| **md** | 40px | Default forms, modal actions | Default |
| **lg** | 48px | Page headers, primary CTAs | Mobile minimum |
| **xl** | 56px | Hero sections, landing pages | Large CTAs |

---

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

---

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

---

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

#### Badge Pattern Decision Tree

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

---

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

---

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

#### Modal Size Guide

| Size | Width | Use Case |
|------|-------|----------|
| **sm** | 384px | Confirmations, simple alerts, delete dialogs |
| **md** | 448px | Standard forms, short content (DEFAULT) |
| **lg** | 512px | Complex forms, medium content |
| **xl** | 576px | Rich content, detailed forms |
| **2xl** | 672px | Wide layouts, data tables |
| **full** | 100% | Immersive experiences, multi-step wizards |

**Mobile Behavior:** All sizes become full-screen on mobile (< 640px)

---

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

---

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

---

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

## 🔗 Cross-References

Continue reading the complete UI Guidelines:

- **Previous: [Part 1 - FOUNDATIONS ←](./UI_GUIDELINES_FOUNDATIONS.md)**
  - Design philosophy and principles
  - Color system and theme definitions
  - Typography and spacing systems

- **Next: [Part 3 - PATTERNS →](./UI_GUIDELINES_PATTERNS.md)**
  - Interaction patterns and animations
  - Form validation and accessibility
  - Module-specific implementations

---

**Document Version:** 1.0.0
**Last Updated:** October 13, 2025
**Maintainer:** Development Team
**Review Cycle:** Update after any significant UI changes

---

*This is a living document. All team members are responsible for keeping it up to date.*

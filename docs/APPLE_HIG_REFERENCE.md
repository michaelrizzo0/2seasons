# Apple Human Interface Guidelines (HIG) - Reference & Implementation Guide

**Version:** 1.0.0
**Last Updated:** October 14, 2025
**Purpose:** Comprehensive reference for Apple-inspired design implementation in 2 Seasons HVAC platform

---

## 📋 Table of Contents

1. [Core Design Principles](#core-design-principles)
2. [Layout & Spacing System](#layout--spacing-system)
3. [Typography Guidelines](#typography-guidelines)
4. [Color System & Dark Mode](#color-system--dark-mode)
5. [Component Design Patterns](#component-design-patterns)
6. [Responsive Design & Breakpoints](#responsive-design--breakpoints)
7. [Navigation Patterns](#navigation-patterns)
8. [Interaction Patterns](#interaction-patterns)
9. [Accessibility Requirements](#accessibility-requirements)
10. [Implementation Checklist](#implementation-checklist)

---

## 🎯 Core Design Principles

Apple's Human Interface Guidelines are built on **four foundational principles** that guide all design decisions:

### 1. Clarity

**Definition:** The interface should be legible and easy to understand.

**Key Attributes:**
- **Legible Text**: Clear, readable typography at all sizes
- **Sharp Icons**: Precise, recognizable iconography
- **Strong Visual Hierarchy**: Clear prioritization of content
- **Focused Content**: Emphasis on most important elements
- **No Ambiguity**: Every element has a clear purpose

**Implementation Guidelines:**
```css
/* Apple-style clarity */
.text-primary {
  /* High contrast for legibility */
  color: #1d1d1f; /* Apple's dark gray for text */
  font-size: 17px; /* Apple's recommended body size */
  line-height: 1.47; /* ~25px line height */
  letter-spacing: -0.022em; /* Subtle tracking */
}

.heading {
  font-weight: 600; /* Semibold for headings */
  letter-spacing: -0.01em;
}
```

**In Our Platform:**
- Use 16px minimum for body text (17px preferred)
- Maintain 4.5:1 contrast ratio minimum (7:1 for small text)
- Clear button labels with action verbs
- Single primary action per screen section

---

### 2. Deference

**Definition:** The UI steps back and lets user content take center stage.

**Key Attributes:**
- **Subtle UI Elements**: Interface doesn't compete with content
- **Fluid Animations**: Smooth, purposeful motion
- **Translucent Layers**: Glass morphism and blur effects
- **Content-First**: User data is the hero
- **Minimal Decoration**: Only necessary visual elements

**Implementation Guidelines:**
```css
/* Apple-style deference - glass morphism */
.glass-surface {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: saturate(180%) blur(20px);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  border: 0.5px solid rgba(255, 255, 255, 0.4);
}

/* Subtle shadows */
.card-shadow {
  box-shadow: 0 2px 16px rgba(0, 0, 0, 0.08);
}

/* Smooth animations */
.transition-smooth {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
```

**In Our Platform:**
- Public pages use glass morphism to let hero images shine
- Employee portal uses minimal chrome to focus on data
- Animations are 200-300ms for purposeful feel
- Borders and dividers are subtle (rgba opacity)

---

### 3. Depth

**Definition:** The interface helps users understand spatial relationships.

**Key Attributes:**
- **Visual Layering**: Clear z-axis hierarchy
- **Smooth Transitions**: Animated state changes
- **Logical Hierarchy**: Parent-child relationships clear
- **Modal Context**: Users always know where they are
- **Reversible Navigation**: Easy to go back

**Implementation Guidelines:**
```css
/* Apple-style depth */
.z-layers {
  /* Base layer */
  --z-base: 0;
  /* Elevated content */
  --z-elevated: 10;
  /* Dropdowns and popovers */
  --z-dropdown: 1000;
  /* Modals and overlays */
  --z-modal: 5000;
  /* Toasts and notifications */
  --z-toast: 9000;
}

/* Elevation shadows */
.elevation-1 {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

.elevation-2 {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.elevation-3 {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
}
```

**In Our Platform:**
- Modals slide up with backdrop blur
- Dropdowns have subtle shadows
- Page transitions maintain context
- Breadcrumbs show navigation depth

---

### 4. Consistency

**Definition:** Familiar patterns and components across all experiences.

**Key Attributes:**
- **Predictable Interactions**: Same gestures do same things
- **Reusable Components**: Shared design patterns
- **Platform Alignment**: Follows OS conventions
- **Visual Coherence**: Unified design language
- **Behavioral Patterns**: Consistent feedback

**In Our Platform:**
- Status badges always use same colors
- Button patterns consistent across all pages
- Form validation follows same rules
- Error messages use same tone and format

---

## 📐 Layout & Spacing System

Apple's layout system is based on **precise spacing**, **golden ratios**, and **8-point grid system**.

### 8-Point Grid System

**Apple's Standard Spacing Scale:**
```css
/* Multiples of 8 for harmony */
--space-1: 4px;   /* Half increment */
--space-2: 8px;   /* Base unit */
--space-3: 12px;  /* 1.5x base */
--space-4: 16px;  /* 2x base (common) */
--space-5: 20px;  /* 2.5x base */
--space-6: 24px;  /* 3x base (common) */
--space-8: 32px;  /* 4x base */
--space-10: 40px; /* 5x base */
--space-12: 48px; /* 6x base */
--space-16: 64px; /* 8x base */
```

**Usage Guidelines:**
- **Padding**: Use 8px increments (16px, 24px, 32px)
- **Margins**: Use 8px increments between components
- **Gutters**: 24px between major sections
- **Safe Areas**: 16px minimum edge insets

### Touch Target Sizes

**Apple HIG Minimum Sizes:**
```css
/* Minimum touch targets */
.touch-target {
  min-width: 44px;   /* Apple HIG minimum */
  min-height: 44px;  /* Ensures tappability */
}

/* Preferred for mobile */
.touch-target-mobile {
  min-width: 48px;
  min-height: 48px;
}

/* Comfortable desktop */
.touch-target-desktop {
  min-width: 40px;
  min-height: 40px;
}
```

**Implementation in Our Platform:**
```typescript
const TOUCH_TARGETS = {
  // Buttons
  buttonSm: { minHeight: '40px', minWidth: '40px' },
  buttonMd: { minHeight: '44px', minWidth: '64px' },
  buttonLg: { minHeight: '48px', minWidth: '88px' },

  // Icon buttons
  iconButton: { minHeight: '44px', minWidth: '44px' },
  iconButtonSmall: { minHeight: '40px', minWidth: '40px' },

  // Table row actions
  tableAction: { minHeight: '40px' },

  // Mobile override
  mobileMinimum: { minHeight: '48px', minWidth: '48px' }
};
```

### Safe Area Insets

```css
/* iOS safe areas (notch, home indicator) */
.page-container {
  padding-top: env(safe-area-inset-top);
  padding-right: env(safe-area-inset-right);
  padding-bottom: env(safe-area-inset-bottom);
  padding-left: env(safe-area-inset-left);
}

/* Fallback for non-iOS */
.page-container {
  padding: 16px;
  padding: max(16px, env(safe-area-inset-top))
           max(16px, env(safe-area-inset-right))
           max(16px, env(safe-area-inset-bottom))
           max(16px, env(safe-area-inset-left));
}
```

---

## 📝 Typography Guidelines

Apple uses **San Francisco (SF)** font family with precise sizing and spacing.

### Font Families

**Apple's System Fonts:**
```css
/* SF Pro Display - for headlines and UI */
.sf-pro-display {
  font-family: -apple-system, BlinkMacSystemFont,
               'SF Pro Display', 'Helvetica Neue',
               system-ui, sans-serif;
}

/* SF Pro Text - for body text */
.sf-pro-text {
  font-family: -apple-system, BlinkMacSystemFont,
               'SF Pro Text', 'Helvetica Neue',
               system-ui, sans-serif;
}

/* SF Mono - for code/monospace */
.sf-mono {
  font-family: ui-monospace, 'SF Mono', Monaco,
               'Cascadia Code', 'Courier New', monospace;
}
```

### iOS/macOS Type Scale

**Apple's Recommended Sizes:**

| Style | Size (iOS) | Size (macOS) | Weight | Usage |
|-------|------------|--------------|--------|-------|
| **Large Title** | 34px | 26px | Regular (400) | Page headers |
| **Title 1** | 28px | 22px | Regular (400) | Section headers |
| **Title 2** | 22px | 17px | Regular (400) | Subsections |
| **Title 3** | 20px | 15px | Regular (400) | Smaller headers |
| **Headline** | 17px | 13px | Semibold (600) | Emphasized text |
| **Body** | 17px | 13px | Regular (400) | Default text |
| **Callout** | 16px | 12px | Regular (400) | Hints/labels |
| **Subheadline** | 15px | 11px | Regular (400) | Secondary info |
| **Footnote** | 13px | 10px | Regular (400) | Captions |
| **Caption 1** | 12px | 10px | Regular (400) | Timestamps |
| **Caption 2** | 11px | 10px | Regular (400) | Smallest text |

**Implementation:**
```css
/* Apple-style typography scale for web */
.text-large-title {
  font-size: 34px;
  line-height: 41px;
  font-weight: 400;
  letter-spacing: 0.374px;
}

.text-title-1 {
  font-size: 28px;
  line-height: 34px;
  font-weight: 400;
  letter-spacing: 0.364px;
}

.text-title-2 {
  font-size: 22px;
  line-height: 28px;
  font-weight: 400;
  letter-spacing: 0.352px;
}

.text-headline {
  font-size: 17px;
  line-height: 22px;
  font-weight: 600; /* Semibold */
  letter-spacing: -0.408px;
}

.text-body {
  font-size: 17px;
  line-height: 22px;
  font-weight: 400;
  letter-spacing: -0.408px;
}
```

### Dynamic Type

Apple recommends supporting user-adjustable text sizes:

```css
/* Responsive typography using clamp() */
.responsive-title {
  font-size: clamp(24px, 5vw, 48px);
  line-height: 1.2;
}

.responsive-body {
  font-size: clamp(16px, 2vw, 18px);
  line-height: 1.47;
}
```

---

## 🎨 Color System & Dark Mode

### Apple's 2025 "Liquid Glass" Design Language

Apple introduced **Liquid Glass** in 2025, emphasizing:
- Translucency and depth
- Fluid responsiveness
- Sophisticated blur effects
- Dynamic color adaptation

### Semantic Colors

Apple uses **semantic color naming** that adapts to light/dark mode:

```css
/* Label colors (text) */
--label-primary: rgba(0, 0, 0, 0.85);        /* Light mode */
--label-primary-dark: rgba(255, 255, 255, 0.85); /* Dark mode */

--label-secondary: rgba(0, 0, 0, 0.55);
--label-secondary-dark: rgba(255, 255, 255, 0.55);

--label-tertiary: rgba(0, 0, 0, 0.3);
--label-tertiary-dark: rgba(255, 255, 255, 0.3);

--label-quaternary: rgba(0, 0, 0, 0.18);
--label-quaternary-dark: rgba(255, 255, 255, 0.18);

/* Fill colors (backgrounds) */
--fill-primary: rgba(120, 120, 128, 0.2);
--fill-primary-dark: rgba(120, 120, 128, 0.36);

--fill-secondary: rgba(120, 120, 128, 0.16);
--fill-secondary-dark: rgba(120, 120, 128, 0.32);

--fill-tertiary: rgba(118, 118, 128, 0.12);
--fill-tertiary-dark: rgba(118, 118, 128, 0.24);

/* Separator colors */
--separator: rgba(60, 60, 67, 0.29);
--separator-dark: rgba(84, 84, 88, 0.6);

/* Background colors */
--background-primary: #ffffff;
--background-primary-dark: #000000;

--background-secondary: #f2f2f7;
--background-secondary-dark: #1c1c1e;

--background-tertiary: #ffffff;
--background-tertiary-dark: #2c2c2e;
```

### Dark Mode Implementation Guidelines

**Apple's Best Practices:**

1. **Never Offer App-Specific Dark Mode Toggle**
   - Respect system preference only
   - Users expect consistency across apps
   - One setting controls everything

2. **Use Semantic Colors**
   - Never hardcode color values
   - Use color sets that adapt automatically
   - Test in both modes continuously

3. **Maintain Contrast Ratios**
   - Minimum 4.5:1 for normal text
   - Minimum 3:1 for large text (>24px)
   - Strive for 7:1 for small, critical text

4. **Adapt Images and Icons**
   - Use SF Symbols (auto-adapt with tinting)
   - Create separate light/dark assets if needed
   - Test full-color images in both modes

**Implementation:**
```css
/* Automatic dark mode adaptation */
:root {
  --text-primary: #1d1d1f;
  --bg-primary: #ffffff;
  --bg-secondary: #f5f5f7;
}

@media (prefers-color-scheme: dark) {
  :root {
    --text-primary: #f5f5f7;
    --bg-primary: #000000;
    --bg-secondary: #1d1d1f;
  }
}

/* Usage */
body {
  color: var(--text-primary);
  background: var(--bg-primary);
}
```

---

## 🧩 Component Design Patterns

### Buttons

**Apple Button Hierarchy:**

1. **Filled (Primary)** - High emphasis, primary action
2. **Tinted (Secondary)** - Medium emphasis
3. **Gray (Tertiary)** - Low emphasis
4. **Plain (Quaternary)** - Lowest emphasis, text-like

**Implementation:**
```css
/* Apple-style filled button */
.btn-filled {
  background: #007aff; /* Apple blue */
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 10px 20px;
  font-size: 17px;
  font-weight: 600;
  min-height: 44px;
  transition: opacity 0.3s;
}

.btn-filled:hover {
  opacity: 0.8;
}

.btn-filled:active {
  opacity: 0.6;
  transform: scale(0.98);
}

/* Apple-style tinted button */
.btn-tinted {
  background: rgba(0, 122, 255, 0.15);
  color: #007aff;
  border: none;
  border-radius: 8px;
  padding: 10px 20px;
  font-size: 17px;
  font-weight: 600;
  min-height: 44px;
}

/* Apple-style plain button */
.btn-plain {
  background: transparent;
  color: #007aff;
  border: none;
  padding: 10px 20px;
  font-size: 17px;
  font-weight: 600;
  min-height: 44px;
}
```

### Cards & Panels

```css
/* Apple-style card */
.apple-card {
  background: var(--background-secondary);
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

/* Elevated card (hover state) */
.apple-card-elevated {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
```

### Lists & Tables

**Apple List Styles:**
- **Inset Grouped**: Rounded corners, inset from edges
- **Plain**: Full-width rows with dividers
- **Sidebar**: Left navigation with hover states

```css
/* Apple inset grouped list */
.list-inset-grouped {
  background: transparent;
  margin: 16px;
}

.list-inset-grouped .list-item {
  background: var(--background-secondary);
  border-radius: 10px;
  padding: 12px 16px;
  margin-bottom: 2px;
}

.list-inset-grouped .list-item:first-child {
  border-top-left-radius: 10px;
  border-top-right-radius: 10px;
}

.list-inset-grouped .list-item:last-child {
  border-bottom-left-radius: 10px;
  border-bottom-right-radius: 10px;
  margin-bottom: 0;
}
```

---

## 📱 Responsive Design & Breakpoints

### Apple's Approach to Responsive Design

Apple focuses on **Size Classes** rather than specific breakpoints:

**Size Classes:**
- **Compact Width**: iPhone portrait, narrow iPad split view
- **Regular Width**: iPad, iPhone landscape, large displays
- **Compact Height**: iPhone landscape
- **Regular Height**: iPhone portrait, iPad

### Content-First Breakpoints

Apple recommends **content-based breakpoints** rather than device-specific:

```css
/* Small devices (phones) */
@media (max-width: 428px) {
  /* iPhone 13 Pro Max and smaller */
}

/* Medium devices (tablets) */
@media (min-width: 744px) {
  /* iPad Mini and up */
}

/* Large devices (desktops) */
@media (min-width: 1024px) {
  /* iPad landscape and up */
}

/* Extra large */
@media (min-width: 1280px) {
  /* Large desktops */
}
```

### Component Transformations

**Apple.com Responsive Patterns:**

#### Header Navigation
```typescript
const HEADER_RESPONSIVE = {
  desktop: {
    // Full navigation visible
    nav: 'horizontal-menu',
    search: 'visible-search-bar',
    items: ['Store', 'Mac', 'iPad', 'iPhone', 'Watch', 'AirPods', 'TV & Home', 'Entertainment', 'Accessories', 'Support']
  },

  tablet: {
    // Condensed navigation
    nav: 'horizontal-menu',
    search: 'search-icon',
    items: ['Store', 'Mac', 'iPad', 'iPhone', 'More...']
  },

  mobile: {
    // Hamburger menu
    nav: 'hamburger-drawer',
    search: 'search-icon',
    items: 'drawer-menu'
  }
};
```

#### Search Transformation
```css
/* Desktop: Full search bar */
@media (min-width: 1024px) {
  .search-container {
    width: 260px;
    background: rgba(0, 0, 0, 0.08);
    border-radius: 8px;
    padding: 8px 16px;
  }
}

/* Tablet/Mobile: Search icon → expands to overlay */
@media (max-width: 1023px) {
  .search-container {
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .search-container.expanded {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 100vh;
    background: rgba(0, 0, 0, 0.95);
    backdrop-filter: blur(20px);
    z-index: 9999;
  }
}
```

### "Nothing Warps" Principle

**Apple's fluid scaling ensures no content distortion:**

```css
/* Fluid typography */
.fluid-text {
  font-size: clamp(14px, 2vw, 18px);
}

/* Fluid spacing */
.fluid-container {
  padding: clamp(16px, 4vw, 48px);
}

/* Aspect ratio preservation */
.media-container {
  aspect-ratio: 16/9;
  width: 100%;
  height: auto;
}

/* Flexible grids */
.responsive-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
}
```

---

## 🔗 Navigation Patterns

### Apple.com Navigation (2023 Redesign)

**Desktop Dropdown Menus:**
- Hover-activated mega menus
- Full-width dropdown with product categories
- Large product images with descriptions
- "Shop" and "Learn more" CTAs

**Mobile All-in-One Menu:**
- Single menu icon on right side
- Tapping a category opens submenu
- Hierarchical navigation with back button
- Search integrated in menu

### Implementation Pattern

```typescript
// Adaptive navigation component
const Navigation = () => {
  const isMobile = useMediaQuery('(max-width: 1023px)');

  return isMobile ? (
    <MobileDrawerMenu />
  ) : (
    <DesktopMegaMenu />
  );
};
```

---

## ⚡ Interaction Patterns

### Hover States

```css
/* Apple-style subtle hover */
.interactive:hover {
  background: rgba(0, 0, 0, 0.04);
  transition: background 0.2s ease;
}

/* Dark mode */
@media (prefers-color-scheme: dark) {
  .interactive:hover {
    background: rgba(255, 255, 255, 0.08);
  }
}
```

### Active/Pressed States

```css
/* Apple button press feedback */
.button:active {
  transform: scale(0.96);
  opacity: 0.8;
  transition: transform 0.1s ease, opacity 0.1s ease;
}
```

### Focus States

```css
/* Apple focus ring */
.focusable:focus {
  outline: 4px solid rgba(0, 122, 255, 0.6);
  outline-offset: 2px;
}

/* Alternate: Focus ring with system color */
.focusable:focus-visible {
  outline: 4px solid -webkit-focus-ring-color;
  outline: 4px solid AccentColor;
}
```

---

## ♿ Accessibility Requirements

### WCAG 2.2 Level AA Alignment

Apple requires apps to meet **WCAG 2.2 Level AA** standards:

1. **Color Contrast**
   - 4.5:1 for normal text
   - 3:1 for large text (≥24px)
   - 3:1 for UI components

2. **Dynamic Type**
   - Support text scaling from 75% to 310%
   - Layout should not break at any size

3. **VoiceOver Support**
   - All interactive elements labeled
   - Logical reading order
   - Status updates announced

4. **Keyboard Navigation**
   - All functions accessible via keyboard
   - Visible focus indicators
   - Logical tab order

### Implementation

```html
<!-- Accessible button -->
<button
  aria-label="Delete customer John Doe"
  class="icon-button"
>
  <svg aria-hidden="true">
    <use href="#trash-icon" />
  </svg>
</button>

<!-- Form with proper associations -->
<label for="email" class="label">Email Address</label>
<input
  type="email"
  id="email"
  aria-describedby="email-helper email-error"
  aria-invalid={hasError}
/>
<span id="email-helper" class="helper-text">
  We'll never share your email
</span>
{hasError && (
  <span id="email-error" role="alert" class="error-text">
    Please enter a valid email
  </span>
)}
```

---

## ✅ Implementation Checklist

### Design Foundations
- [ ] Implement 8-point grid spacing system
- [ ] Use semantic color naming (label, fill, background)
- [ ] Support automatic dark mode switching
- [ ] Use system font stack (-apple-system)
- [ ] Maintain 44px minimum touch targets
- [ ] Test at 200% text zoom

### Components
- [ ] Button hierarchy: Filled > Tinted > Gray > Plain
- [ ] Cards with 12px border radius
- [ ] Lists with inset grouped style
- [ ] Modals with blur backdrop
- [ ] Smooth 0.3s cubic-bezier transitions

### Responsive Behavior
- [ ] Mobile-first approach
- [ ] Content-based breakpoints
- [ ] No content distortion at any size
- [ ] Navigation transforms: Menu → Hamburger
- [ ] Search transforms: Bar → Icon → Overlay
- [ ] Fluid typography with clamp()

### Interactions
- [ ] Hover states: 4% opacity background
- [ ] Active states: 0.96 scale
- [ ] Focus rings: 4px with 2px offset
- [ ] Loading states: Skeleton > Spinner
- [ ] Error states: Red border + icon + message

### Accessibility
- [ ] WCAG 2.2 Level AA compliant
- [ ] Screen reader tested (VoiceOver/NVDA)
- [ ] Keyboard navigation complete
- [ ] ARIA labels on icon buttons
- [ ] Focus management in modals
- [ ] Error announcements with role="alert"

### Dark Mode
- [ ] Automatic system preference detection
- [ ] No app-specific toggle
- [ ] All colors use semantic naming
- [ ] Images tested in both modes
- [ ] Contrast ratios maintained

---

## 📚 Additional Resources

**Official Apple Documentation:**
- Human Interface Guidelines: https://developer.apple.com/design/human-interface-guidelines
- SF Symbols: https://developer.apple.com/sf-symbols/
- Design Resources: https://developer.apple.com/design/resources/
- WWDC 2019 - Dark Mode: https://developer.apple.com/videos/play/wwdc2019/214/

**Analysis & Implementation:**
- Apple's responsive approach focuses on content, not devices
- 2023 website redesign introduced hover dropdowns
- 2025 "Liquid Glass" visual language emphasizes depth
- Accessibility is non-negotiable in Apple's ecosystem

---

**Document Version:** 1.0.0
**Last Updated:** October 14, 2025
**Next Review:** November 14, 2025
**Maintained By:** 2 Seasons Development Team

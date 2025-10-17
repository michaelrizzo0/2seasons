# Apple Component Specifications - Detailed Sizing, Formatting & Animations

**Version:** 1.0.0
**Last Updated:** October 14, 2025
**Purpose:** Precise measurements and animations for Apple-style components

---

## 📋 Table of Contents

1. [Search Bar Specifications](#search-bar-specifications)
2. [Dropdown Menu Sizing](#dropdown-menu-sizing)
3. [Letter Sizing & Typography](#letter-sizing--typography)
4. [Option List Formatting](#option-list-formatting)
5. [Animation Specifications](#animation-specifications)
6. [Input Field Sizing](#input-field-sizing)
7. [Hover & Focus States](#hover--focus-states)

---

## 🔍 Search Bar Specifications

### Desktop Search Bar (Full)

**Apple.com Implementation:**
```css
.search-bar-desktop {
  /* Dimensions */
  width: 260px;
  height: 44px;

  /* Background */
  background: rgba(0, 0, 0, 0.08);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);

  /* Border */
  border: none;
  border-radius: 22px; /* Half of height for pill shape */

  /* Padding */
  padding: 0 16px 0 44px; /* Left padding for icon */

  /* Typography */
  font-size: 17px;
  font-weight: 400;
  color: rgba(0, 0, 0, 0.85);
  letter-spacing: -0.022em;

  /* Icon positioning */
  background-image: url('search-icon.svg');
  background-position: 16px center;
  background-repeat: no-repeat;
  background-size: 20px 20px;

  /* Transition */
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.search-bar-desktop:focus {
  /* Expanded on focus */
  width: 320px;
  background: rgba(0, 0, 0, 0.12);
  outline: 4px solid rgba(0, 122, 255, 0.4);
  outline-offset: 0;
}

.search-bar-desktop::placeholder {
  color: rgba(0, 0, 0, 0.3);
  font-size: 17px;
  font-weight: 400;
}
```

**Dark Mode:**
```css
@media (prefers-color-scheme: dark) {
  .search-bar-desktop {
    background: rgba(255, 255, 255, 0.15);
    color: rgba(255, 255, 255, 0.85);
  }

  .search-bar-desktop:focus {
    background: rgba(255, 255, 255, 0.2);
  }

  .search-bar-desktop::placeholder {
    color: rgba(255, 255, 255, 0.4);
  }
}
```

### Mobile Search Icon → Overlay

**Icon Button (Collapsed):**
```css
.search-icon-mobile {
  /* Touch target */
  width: 44px;
  height: 44px;

  /* Icon size */
  display: flex;
  align-items: center;
  justify-content: center;

  /* Visual */
  background: transparent;
  border: none;
  border-radius: 22px;

  /* Icon */
  > svg {
    width: 20px;
    height: 20px;
    stroke-width: 2.5px;
  }

  /* Tap feedback */
  transition: background 0.2s ease;
}

.search-icon-mobile:active {
  background: rgba(0, 0, 0, 0.08);
  transform: scale(0.95);
}
```

**Expanded Overlay:**
```css
.search-overlay-mobile {
  /* Full screen overlay */
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;

  /* Background */
  background: rgba(0, 0, 0, 0.97);
  backdrop-filter: blur(40px);
  -webkit-backdrop-filter: blur(40px);

  /* Animation */
  animation: searchOverlayFadeIn 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.search-input-overlay {
  /* Full width input */
  width: calc(100% - 32px);
  height: 52px; /* Larger on mobile */
  margin: 16px;

  /* Background */
  background: rgba(255, 255, 255, 0.12);
  border: none;
  border-radius: 12px;

  /* Padding */
  padding: 0 48px 0 52px; /* Space for icons */

  /* Typography */
  font-size: 18px;
  font-weight: 400;
  color: #ffffff;

  /* Auto-focus */
  &:focus {
    outline: none;
    background: rgba(255, 255, 255, 0.18);
  }
}

@keyframes searchOverlayFadeIn {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```

### Search Results Dropdown

```css
.search-results-dropdown {
  /* Positioning */
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;

  /* Dimensions */
  max-height: 480px;
  overflow-y: auto;

  /* Background */
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(40px);
  -webkit-backdrop-filter: blur(40px);

  /* Border */
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);

  /* Animation */
  animation: dropdownSlideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.search-result-item {
  /* Layout */
  display: flex;
  align-items: center;
  gap: 12px;

  /* Dimensions */
  padding: 12px 16px;
  min-height: 56px;

  /* Border */
  border-bottom: 0.5px solid rgba(0, 0, 0, 0.1);

  /* Typography */
  font-size: 15px;
  color: rgba(0, 0, 0, 0.85);

  /* Interaction */
  cursor: pointer;
  transition: background 0.2s ease;
}

.search-result-item:hover {
  background: rgba(0, 0, 0, 0.04);
}

.search-result-item:active {
  background: rgba(0, 0, 0, 0.08);
}

@keyframes dropdownSlideIn {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```

---

## 📝 Dropdown Menu Sizing

### Desktop Mega Menu (Apple.com Style)

**Menu Container:**
```css
.mega-menu-dropdown {
  /* Positioning */
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;

  /* Dimensions */
  width: 100vw;
  max-height: 0;
  overflow: hidden;

  /* Background */
  background: rgba(245, 245, 247, 0.95);
  backdrop-filter: blur(40px);
  -webkit-backdrop-filter: blur(40px);

  /* Border */
  border-top: 0.5px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);

  /* Animation */
  transition: max-height 0.4s cubic-bezier(0.4, 0, 0.2, 1),
              opacity 0.4s ease;
  opacity: 0;
}

.mega-menu-dropdown.open {
  max-height: 600px;
  opacity: 1;
}

.mega-menu-content {
  /* Layout */
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 32px;

  /* Padding */
  padding: 48px 64px;
  max-width: 1280px;
  margin: 0 auto;
}
```

**Menu Items:**
```css
.mega-menu-section {
  /* Layout */
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.mega-menu-section-title {
  /* Typography */
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(0, 0, 0, 0.5);

  /* Spacing */
  margin-bottom: 8px;
}

.mega-menu-item {
  /* Layout */
  display: flex;
  align-items: center;
  gap: 12px;

  /* Dimensions */
  padding: 8px 12px;
  border-radius: 8px;

  /* Typography */
  font-size: 15px;
  font-weight: 400;
  color: rgba(0, 0, 0, 0.85);
  text-decoration: none;

  /* Transition */
  transition: background 0.2s ease;
}

.mega-menu-item:hover {
  background: rgba(0, 0, 0, 0.04);
}

.mega-menu-item-image {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  object-fit: cover;
}
```

### Mobile Drawer Menu

**Hamburger Icon:**
```css
.hamburger-button {
  /* Touch target */
  width: 44px;
  height: 44px;

  /* Layout */
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;

  /* Visual */
  background: transparent;
  border: none;
  cursor: pointer;
}

.hamburger-line {
  /* Dimensions */
  width: 18px;
  height: 2px;

  /* Visual */
  background: currentColor;
  border-radius: 1px;

  /* Animation */
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Animated to X when open */
.hamburger-button.open .hamburger-line:nth-child(1) {
  transform: rotate(45deg) translate(5px, 5px);
}

.hamburger-button.open .hamburger-line:nth-child(2) {
  opacity: 0;
}

.hamburger-button.open .hamburger-line:nth-child(3) {
  transform: rotate(-45deg) translate(5px, -5px);
}
```

**Drawer Menu:**
```css
.drawer-menu {
  /* Positioning */
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;

  /* Dimensions */
  width: min(320px, 85vw);

  /* Background */
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(40px);
  -webkit-backdrop-filter: blur(40px);

  /* Shadow */
  box-shadow: -4px 0 24px rgba(0, 0, 0, 0.15);

  /* Animation */
  transform: translateX(100%);
  transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);

  /* Z-index */
  z-index: 9999;
}

.drawer-menu.open {
  transform: translateX(0);
}

.drawer-menu-item {
  /* Dimensions */
  padding: 16px 24px;
  min-height: 56px;

  /* Layout */
  display: flex;
  align-items: center;
  justify-content: space-between;

  /* Border */
  border-bottom: 0.5px solid rgba(0, 0, 0, 0.1);

  /* Typography */
  font-size: 17px;
  font-weight: 400;
  color: rgba(0, 0, 0, 0.85);

  /* Interaction */
  cursor: pointer;
  transition: background 0.2s ease;
}

.drawer-menu-item:active {
  background: rgba(0, 0, 0, 0.04);
}
```

---

## 📏 Letter Sizing & Typography

### Apple's Character Spacing

**Heading Letter Spacing:**
```css
.heading-display {
  font-size: 48px;
  letter-spacing: -0.96px; /* -2% tracking */
}

.heading-large {
  font-size: 36px;
  letter-spacing: -0.72px; /* -2% tracking */
}

.heading-title {
  font-size: 28px;
  letter-spacing: -0.56px; /* -2% tracking */
}

.heading-subtitle {
  font-size: 22px;
  letter-spacing: -0.44px; /* -2% tracking */
}
```

**Body Letter Spacing:**
```css
.body-large {
  font-size: 19px;
  letter-spacing: -0.45px; /* -2.4% tracking */
}

.body-normal {
  font-size: 17px;
  letter-spacing: -0.408px; /* -2.4% tracking */
}

.body-small {
  font-size: 15px;
  letter-spacing: -0.24px; /* -1.6% tracking */
}

.body-caption {
  font-size: 13px;
  letter-spacing: -0.078px; /* -0.6% tracking */
}
```

**Uppercase Text:**
```css
.text-uppercase {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.72px; /* +6% tracking */
}
```

### Line Height Ratios

```css
/* Apple's line height formula: fontSize × 1.29 */
.line-height-display {
  font-size: 48px;
  line-height: 52px; /* 1.08 ratio - tighter for large text */
}

.line-height-heading {
  font-size: 28px;
  line-height: 34px; /* 1.21 ratio */
}

.line-height-body {
  font-size: 17px;
  line-height: 25px; /* 1.47 ratio - looser for readability */
}
```

---

## 📦 Option List Formatting

### Select Dropdown Options

**Option Container:**
```css
.select-dropdown-options {
  /* Positioning */
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;

  /* Dimensions */
  max-height: 280px;
  overflow-y: auto;

  /* Background */
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(40px);

  /* Border */
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);

  /* Spacing */
  padding: 8px 0;

  /* Animation */
  animation: optionsSlideIn 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes optionsSlideIn {
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
```

**Individual Options:**
```css
.select-option {
  /* Dimensions */
  padding: 10px 16px;
  min-height: 44px;

  /* Layout */
  display: flex;
  align-items: center;
  justify-content: space-between;

  /* Typography */
  font-size: 17px;
  font-weight: 400;
  color: rgba(0, 0, 0, 0.85);

  /* Interaction */
  cursor: pointer;
  transition: background 0.15s ease;
}

.select-option:hover {
  background: rgba(0, 0, 0, 0.04);
}

.select-option:active {
  background: rgba(0, 0, 0, 0.08);
}

.select-option.selected {
  background: rgba(0, 122, 255, 0.08);
  color: #007aff;
  font-weight: 600;
}

.select-option.selected::after {
  content: '✓';
  font-size: 18px;
  font-weight: 700;
  color: #007aff;
}
```

**Option Groups:**
```css
.select-option-group {
  /* Spacing */
  padding: 12px 16px 4px;

  /* Typography */
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(0, 0, 0, 0.5);
}

.select-option-group + .select-option {
  /* First option after group has no top border */
  margin-top: 4px;
}
```

### Multi-Select Options

```css
.multi-select-option {
  /* Layout includes checkbox */
  display: flex;
  align-items: center;
  gap: 12px;

  /* Dimensions */
  padding: 10px 16px;
  min-height: 44px;
}

.multi-select-checkbox {
  /* Dimensions */
  width: 20px;
  height: 20px;

  /* Visual */
  border: 2px solid rgba(0, 0, 0, 0.3);
  border-radius: 6px;

  /* Transition */
  transition: all 0.2s ease;
}

.multi-select-checkbox.checked {
  background: #007aff;
  border-color: #007aff;

  /* Checkmark */
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath fill='white' d='M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z'/%3E%3C/svg%3E");
  background-size: 14px;
  background-position: center;
  background-repeat: no-repeat;
}
```

---

## 🎬 Animation Specifications

### Timing Functions

**Apple's Easing Curves:**
```css
/* Standard ease (most common) */
--ease-standard: cubic-bezier(0.4, 0, 0.2, 1);

/* Deceleration (entering screen) */
--ease-decelerate: cubic-bezier(0, 0, 0.2, 1);

/* Acceleration (leaving screen) */
--ease-accelerate: cubic-bezier(0.4, 0, 1, 1);

/* Sharp (quick, snappy) */
--ease-sharp: cubic-bezier(0.4, 0, 0.6, 1);

/* Spring (bouncy, playful) */
--ease-spring: cubic-bezier(0.68, -0.55, 0.265, 1.55);
```

### Duration Scale

```css
/* Micro-interactions */
--duration-instant: 100ms;    /* Hover, checkbox */
--duration-quick: 150ms;      /* Button press */
--duration-fast: 200ms;       /* Dropdown open */
--duration-normal: 300ms;     /* Modal, drawer */
--duration-slow: 400ms;       /* Page transition */
--duration-slower: 500ms;     /* Complex animations */
```

### Common Animations

**Fade In:**
```css
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.fade-in {
  animation: fadeIn 0.3s var(--ease-standard);
}
```

**Slide Up (Modal):**
```css
@keyframes slideUp {
  from {
    transform: translateY(100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.modal-enter {
  animation: slideUp 0.4s var(--ease-decelerate);
}
```

**Scale Grow (Popover):**
```css
@keyframes scaleGrow {
  from {
    transform: scale(0.9);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

.popover-enter {
  animation: scaleGrow 0.25s var(--ease-standard);
  transform-origin: top center;
}
```

**Shimmer (Loading):**
```css
@keyframes shimmer {
  0% {
    background-position: -1000px 0;
  }
  100% {
    background-position: 1000px 0;
  }
}

.skeleton-loading {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.3) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  background-size: 1000px 100%;
  animation: shimmer 2s infinite;
}
```

**Pulse (Notification):**
```css
@keyframes pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.05);
  }
}

.notification-pulse {
  animation: pulse 2s ease-in-out infinite;
}
```

---

## 📐 Input Field Sizing

### Text Input Variants

**Small Input:**
```css
.input-sm {
  height: 36px;
  padding: 0 12px;
  font-size: 15px;
  border-radius: 8px;
}
```

**Medium Input (Default):**
```css
.input-md {
  height: 44px;
  padding: 0 16px;
  font-size: 17px;
  border-radius: 10px;
}
```

**Large Input:**
```css
.input-lg {
  height: 52px;
  padding: 0 20px;
  font-size: 19px;
  border-radius: 12px;
}
```

### Textarea Sizing

```css
.textarea {
  /* Minimum height */
  min-height: 88px; /* 2 lines */

  /* Padding */
  padding: 12px 16px;

  /* Typography */
  font-size: 17px;
  line-height: 25px;

  /* Border */
  border-radius: 12px;

  /* Resize */
  resize: vertical;
}
```

---

## ✨ Hover & Focus States

### Hover Transitions

```css
.interactive-element {
  /* Base state */
  background: transparent;
  transform: translateY(0);
  transition: all 0.2s var(--ease-standard);
}

.interactive-element:hover {
  /* Subtle background */
  background: rgba(0, 0, 0, 0.04);
}

/* Cards lift on hover */
.card-interactive:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

/* Buttons darken slightly */
.button-filled:hover {
  filter: brightness(0.95);
}
```

### Focus Rings

```css
.focusable {
  /* Remove default outline */
  outline: none;

  /* Custom focus ring */
  position: relative;
}

.focusable:focus-visible::after {
  content: '';
  position: absolute;
  inset: -4px;
  border: 4px solid rgba(0, 122, 255, 0.6);
  border-radius: inherit;
  pointer-events: none;
  animation: focusRingAppear 0.2s ease;
}

@keyframes focusRingAppear {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
```

---

## 🎯 Implementation Examples

### Complete Search Bar Component

```tsx
// SearchBar.tsx
import { useState, useEffect } from 'react';

export const SearchBar = ({ onSearch, placeholder = "Search..." }) => {
  const [value, setValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className={`search-container ${isExpanded ? 'expanded' : ''}`}>
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder}
        className="search-input"
        style={{
          width: isFocused ? '320px' : '260px',
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
        }}
      />
    </div>
  );
};
```

### Complete Dropdown Menu

```tsx
// Dropdown.tsx
export const Dropdown = ({ options, value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="dropdown-container">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="dropdown-trigger"
      >
        {value || 'Select option...'}
      </button>

      {isOpen && (
        <div
          className="dropdown-menu"
          style={{
            animation: 'optionsSlideIn 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
          }}
        >
          {options.map(option => (
            <div
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`dropdown-option ${
                value === option.value ? 'selected' : ''
              }`}
            >
              {option.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
```

---

**Document Version:** 1.0.0
**Last Updated:** October 14, 2025
**Cross-Reference:** See also `APPLE_HIG_REFERENCE.md`

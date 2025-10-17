# Accessibility Implementation Guide

## Overview

This application implements WCAG 2.2 Level AAA accessibility standards to ensure all users, including those with disabilities, can access and use the application effectively.

## Features Implemented

### 1. Skip Navigation Links
- **Location**: Root layout (`/src/app/layout.tsx`)
- **Purpose**: Allows keyboard users to bypass repetitive navigation
- **Implementation**:
  - Skip to main content
  - Skip to navigation
  - Skip to search
- **Keyboard Shortcut**: Tab to reveal, Enter to activate

### 2. Keyboard Navigation

#### Focus Management
- Visible focus indicators on all interactive elements (2px blue outline with offset)
- Logical tab order following visual flow
- Focus trapping in modals and dialogs
- Auto-focus on important elements (search inputs, form fields)

#### Keyboard Shortcuts
- **/** - Open search
- **?** - Help menu (Shift + /)
- **Escape** - Close modals/overlays

#### Implementation Files
- `/src/lib/accessibility.ts` - Core utilities
- `/src/hooks/useAccessibility.ts` - React hooks

### 3. Screen Reader Support

#### ARIA Labels
All interactive elements have appropriate ARIA labels:
- Buttons: `aria-label` describing action
- Links: Clear link text or `aria-label`
- Forms: `aria-required`, `aria-invalid`, `aria-describedby`
- Regions: `role="main"`, `role="navigation"`, `role="search"`, `role="banner"`

#### Live Regions
- Screen reader announcements for:
  - Navigation changes
  - Loading states
  - Form errors
  - Success messages
  - Error messages

#### Implementation
```typescript
import { useAnnouncer } from '@/hooks/useAccessibility';

const { announce, announceError, announceSuccess } = useAnnouncer();

// Announce navigation
announceNavigation('Dashboard');

// Announce errors
announceError('Invalid email address');

// Announce success
announceSuccess('Login successful');
```

### 4. Form Accessibility

#### Features
- Clear labels for all form fields
- Required field indicators with screen reader text
- Inline error messages with `role="alert"`
- Error announcements to screen readers
- Auto-focus on first field
- Proper autocomplete attributes

#### Example Implementation
```typescript
import { useFormField } from '@/hooks/useAccessibility';

const { error, setError, getFieldProps, getErrorProps } = useFormField('email');

<input {...getFieldProps()} />
{error && <div {...getErrorProps()}>{error}</div>}
```

### 5. Color Contrast

#### Standards Met
- **Normal text**: 7:1 contrast ratio (AAA)
- **Large text**: 4.5:1 contrast ratio (AAA)
- **UI components**: 3:1 contrast ratio minimum

#### High Contrast Mode
- Detects system preference: `prefers-contrast: high`
- Automatically adjusts:
  - Border widths (2px)
  - Outline widths (2px)
  - Enhanced focus indicators

### 6. Reduced Motion

#### Implementation
- Detects `prefers-reduced-motion` media query
- Disables or minimizes:
  - Animations
  - Transitions
  - Parallax effects
  - Auto-playing videos

#### Usage
```typescript
import { useReducedMotion } from '@/hooks/useAccessibility';

const { prefersReducedMotion, getAnimationDuration } = useReducedMotion();

const duration = getAnimationDuration(300); // Returns 0 if reduced motion preferred
```

### 7. Semantic HTML

#### Landmarks
- `<header role="banner">` - Site header
- `<nav role="navigation">` - Navigation menus
- `<main role="main" id="main-content">` - Main content
- `<footer role="contentinfo">` - Site footer
- `<aside role="complementary">` - Sidebar content
- `<form role="search">` - Search forms

#### Headings
- Proper heading hierarchy (h1 -> h2 -> h3)
- No skipped heading levels
- Descriptive heading text

### 8. Focus Indicators

#### Visible Focus
- All interactive elements have visible focus states
- Focus ring: 2px solid blue with 2px offset
- High contrast mode: Enhanced focus visibility

#### CSS Implementation
```css
:focus-visible {
  outline: 2px solid #3b82f6;
  outline-offset: 2px;
}

/* Custom Tailwind classes */
.focus:outline-none.focus:ring-2.focus:ring-blue-500
```

## Component Accessibility Checklist

### ✅ Header
- [x] Role="banner"
- [x] Skip navigation links
- [x] ARIA labels on all buttons/links
- [x] Keyboard navigation support
- [x] Mobile menu with proper ARIA attributes
- [x] Search with aria-expanded, aria-controls

### ✅ Forms (Login, etc.)
- [x] Label for every input
- [x] Required field indicators
- [x] Error messages with role="alert"
- [x] Screen reader announcements
- [x] Auto-focus on first field
- [x] Proper autocomplete attributes

### ✅ Modals/Dialogs
- [x] role="dialog"
- [x] aria-modal="true"
- [x] aria-label or aria-labelledby
- [x] Focus trap
- [x] Escape key to close
- [x] Focus restoration on close

### ✅ Tables (Client list, etc.)
- [x] Proper table structure
- [x] Column headers with scope
- [x] Row headers where applicable
- [x] Caption or aria-label
- [x] Sortable columns announced

### ✅ Buttons
- [x] Descriptive text or aria-label
- [x] Visual focus indicator
- [x] Disabled state communicated
- [x] Loading state announced

## Testing

### Automated Testing
```bash
# Run accessibility linter
npm run lint:a11y

# Run automated a11y tests
npm run test:a11y
```

### Manual Testing Checklist

#### Keyboard Navigation
- [ ] Tab through all interactive elements
- [ ] Verify focus visibility
- [ ] Test keyboard shortcuts
- [ ] Verify modal focus trapping
- [ ] Test form submission with keyboard

#### Screen Reader Testing
- [ ] NVDA (Windows)
- [ ] JAWS (Windows)
- [ ] VoiceOver (macOS/iOS)
- [ ] TalkBack (Android)

#### Browser Testing
- [ ] Chrome (with extensions off)
- [ ] Firefox
- [ ] Safari
- [ ] Edge

#### Tools
- **Lighthouse**: Accessibility audit
- **axe DevTools**: Automated testing
- **WAVE**: Web accessibility evaluation
- **Accessibility Insights**: Microsoft's testing tool

## Configuration

### Enable/Disable Features

Edit `/src/lib/accessibility.ts`:

```typescript
export const A11Y_CONFIG = {
  announcements: true,        // Screen reader announcements
  keyboardShortcuts: true,    // Keyboard shortcuts
  highContrast: true,         // High contrast mode support
  reducedMotion: true,        // Reduced motion support
  focusVisible: true,         // Focus indicators
};
```

## Resources

### WCAG 2.2 Guidelines
- [Understanding WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/)
- [How to Meet WCAG (Quick Reference)](https://www.w3.org/WAI/WCAG22/quickref/)

### Testing Tools
- [Lighthouse](https://developers.google.com/web/tools/lighthouse)
- [axe DevTools](https://www.deque.com/axe/devtools/)
- [WAVE](https://wave.webaim.org/)
- [Pa11y](https://pa11y.org/)

### Best Practices
- [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/)
- [Inclusive Components](https://inclusive-components.design/)
- [A11y Project](https://www.a11yproject.com/)

## Support

For accessibility issues or questions:
1. Check this documentation
2. Review WCAG 2.2 guidelines
3. Test with screen readers and accessibility tools
4. Contact the development team

## Future Improvements

### Planned Features
- [ ] High contrast theme toggle
- [ ] Font size adjustment
- [ ] Keyboard shortcuts help modal
- [ ] ARIA live region for dynamic content updates
- [ ] Focus management for SPAs
- [ ] Voice control support
- [ ] Internationalization (i18n) with screen reader support

### Under Consideration
- [ ] Dyslexia-friendly font option
- [ ] Color blindness modes
- [ ] Text-to-speech for content
- [ ] Captions for all video content
- [ ] Descriptive audio for visual content

/**
 * Accessibility Configuration and Utilities
 * Implements WCAG 2.2 Level AAA standards
 */

export const A11Y_CONFIG = {
  announcements: true,
  keyboardShortcuts: true,
  highContrast: true,
  reducedMotion: true,
  focusVisible: true,
};

/**
 * Screen Reader Announcer
 * Announces messages to screen readers using ARIA live regions
 */
export class ScreenReaderAnnouncer {
  private static instance: ScreenReaderAnnouncer;
  private politeRegion: HTMLDivElement | null = null;
  private assertiveRegion: HTMLDivElement | null = null;

  private constructor() {
    if (typeof window !== 'undefined') {
      this.initializeRegions();
    }
  }

  static getInstance(): ScreenReaderAnnouncer {
    if (!ScreenReaderAnnouncer.instance) {
      ScreenReaderAnnouncer.instance = new ScreenReaderAnnouncer();
    }
    return ScreenReaderAnnouncer.instance;
  }

  private initializeRegions() {
    // Polite announcements (don't interrupt)
    this.politeRegion = document.createElement('div');
    this.politeRegion.setAttribute('role', 'status');
    this.politeRegion.setAttribute('aria-live', 'polite');
    this.politeRegion.setAttribute('aria-atomic', 'true');
    this.politeRegion.className = 'sr-only';
    document.body.appendChild(this.politeRegion);

    // Assertive announcements (interrupt immediately)
    this.assertiveRegion = document.createElement('div');
    this.assertiveRegion.setAttribute('role', 'alert');
    this.assertiveRegion.setAttribute('aria-live', 'assertive');
    this.assertiveRegion.setAttribute('aria-atomic', 'true');
    this.assertiveRegion.className = 'sr-only';
    document.body.appendChild(this.assertiveRegion);
  }

  announce(message: string, priority: 'polite' | 'assertive' = 'polite') {
    if (!A11Y_CONFIG.announcements) return;

    const region = priority === 'assertive' ? this.assertiveRegion : this.politeRegion;
    if (!region) return;

    // Clear and set new message
    region.textContent = '';
    setTimeout(() => {
      region.textContent = message;
    }, 100);
  }

  announceNavigation(pageName: string) {
    this.announce(`Navigated to ${pageName}`, 'polite');
  }

  announceError(error: string) {
    this.announce(`Error: ${error}`, 'assertive');
  }

  announceSuccess(message: string) {
    this.announce(`Success: ${message}`, 'polite');
  }

  announceLoading(isLoading: boolean, context?: string) {
    if (isLoading) {
      this.announce(context ? `Loading ${context}` : 'Loading', 'polite');
    } else {
      this.announce(context ? `${context} loaded` : 'Content loaded', 'polite');
    }
  }
}

/**
 * Keyboard Navigation Utilities
 */
export const KeyboardNav = {
  // Trap focus within a container (for modals, dialogs)
  trapFocus(container: HTMLElement) {
    const focusableElements = container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        // Shift + Tab
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        // Tab
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    container.addEventListener('keydown', handleTabKey);
    return () => container.removeEventListener('keydown', handleTabKey);
  },

  // Restore focus to previous element
  restoreFocus(previousElement: HTMLElement | null) {
    if (previousElement && typeof previousElement.focus === 'function') {
      previousElement.focus();
    }
  },

  // Get all focusable elements in a container
  getFocusableElements(container: HTMLElement): HTMLElement[] {
    return Array.from(
      container.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  },
};

/**
 * Color Contrast Utilities
 * Ensures WCAG AAA compliance (7:1 for normal text, 4.5:1 for large text)
 */
export const ColorContrast = {
  // Calculate relative luminance
  getLuminance(hex: string): number {
    const rgb = parseInt(hex.slice(1), 16);
    const r = (rgb >> 16) & 0xff;
    const g = (rgb >> 8) & 0xff;
    const b = (rgb >> 0) & 0xff;

    const [rs, gs, bs] = [r, g, b].map((c) => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  },

  // Calculate contrast ratio
  getContrastRatio(color1: string, color2: string): number {
    const lum1 = this.getLuminance(color1);
    const lum2 = this.getLuminance(color2);
    const lighter = Math.max(lum1, lum2);
    const darker = Math.min(lum1, lum2);
    return (lighter + 0.05) / (darker + 0.05);
  },

  // Check if contrast meets WCAG AAA
  meetsAAA(foreground: string, background: string, isLargeText = false): boolean {
    const ratio = this.getContrastRatio(foreground, background);
    return isLargeText ? ratio >= 4.5 : ratio >= 7;
  },

  // Check if contrast meets WCAG AA
  meetsAA(foreground: string, background: string, isLargeText = false): boolean {
    const ratio = this.getContrastRatio(foreground, background);
    return isLargeText ? ratio >= 3 : ratio >= 4.5;
  },
};

/**
 * Reduced Motion Support
 */
export const MotionPreference = {
  prefersReducedMotion(): boolean {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  },

  getAnimationDuration(defaultMs: number): number {
    return this.prefersReducedMotion() ? 0 : defaultMs;
  },

  shouldAnimate(): boolean {
    return !this.prefersReducedMotion() && A11Y_CONFIG.reducedMotion;
  },
};

/**
 * Focus Management
 */
export const FocusManager = {
  // Set focus with optional delay
  setFocus(element: HTMLElement | null, delay = 0) {
    if (!element) return;

    if (delay > 0) {
      setTimeout(() => element.focus(), delay);
    } else {
      element.focus();
    }
  },

  // Create visible focus indicator
  createFocusRing(color = 'blue'): string {
    if (!A11Y_CONFIG.focusVisible) return '';

    const colors: Record<string, string> = {
      blue: 'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-black',
      red: 'focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-black',
      green: 'focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-black',
      white: 'focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black',
    };

    return colors[color] || colors.blue;
  },
};

/**
 * Form Accessibility
 */
export const FormA11y = {
  // Generate unique IDs for form elements
  generateId(prefix: string): string {
    return `${prefix}-${Math.random().toString(36).substr(2, 9)}`;
  },

  // Announce form errors
  announceFormError(fieldName: string, error: string) {
    const announcer = ScreenReaderAnnouncer.getInstance();
    announcer.announceError(`${fieldName}: ${error}`);
  },

  // Announce form success
  announceFormSuccess(message: string) {
    const announcer = ScreenReaderAnnouncer.getInstance();
    announcer.announceSuccess(message);
  },

  // Get ARIA error attributes
  getErrorAttributes(error?: string, errorId?: string) {
    if (!error) return {};

    return {
      'aria-invalid': 'true' as const,
      'aria-describedby': errorId,
    };
  },
};

/**
 * Landmark Navigation
 */
export const LandmarkNav = {
  landmarks: {
    main: 'main',
    navigation: 'navigation',
    search: 'search',
    form: 'form',
    contentinfo: 'contentinfo',
    banner: 'banner',
    complementary: 'complementary',
  },

  skipLinks: [
    { href: '#main-content', label: 'Skip to main content' },
    { href: '#navigation', label: 'Skip to navigation' },
    { href: '#search', label: 'Skip to search' },
  ],
};

/**
 * Keyboard Shortcuts
 */
export const KeyboardShortcuts = {
  // Common shortcuts
  shortcuts: {
    search: { key: '/', ctrl: false, alt: false, shift: false },
    help: { key: '?', ctrl: false, alt: false, shift: true },
    escape: { key: 'Escape', ctrl: false, alt: false, shift: false },
  },

  // Check if keyboard event matches shortcut
  matches(event: KeyboardEvent, shortcutKey: string): boolean {
    const shortcut = this.shortcuts[shortcutKey as keyof typeof this.shortcuts];
    if (!shortcut) return false;

    return (
      event.key === shortcut.key &&
      event.ctrlKey === shortcut.ctrl &&
      event.altKey === shortcut.alt &&
      event.shiftKey === shortcut.shift
    );
  },

  // Prevent default if matches
  handle(event: KeyboardEvent, shortcutKey: string, callback: () => void): boolean {
    if (!A11Y_CONFIG.keyboardShortcuts) return false;

    if (this.matches(event, shortcutKey)) {
      event.preventDefault();
      callback();
      return true;
    }
    return false;
  },
};

/**
 * High Contrast Mode Detection
 */
export const HighContrast = {
  isEnabled(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(prefers-contrast: high)').matches ||
      window.matchMedia('(prefers-contrast: more)').matches
    );
  },

  getStyles() {
    if (!this.isEnabled() || !A11Y_CONFIG.highContrast) return {};

    return {
      borderWidth: '2px',
      outlineWidth: '2px',
    };
  },
};

// Export singleton instance
export const announcer = typeof window !== 'undefined' ? ScreenReaderAnnouncer.getInstance() : null;

/**
 * Accessibility React Hooks
 * Custom hooks for implementing accessible features
 */

import { useEffect, useRef, useCallback, useState } from 'react';
import {
  ScreenReaderAnnouncer,
  KeyboardNav,
  MotionPreference,
  FocusManager,
  KeyboardShortcuts,
  A11Y_CONFIG,
} from '@/lib/accessibility';

/**
 * Hook for screen reader announcements
 */
export function useAnnouncer() {
  const announcerRef = useRef<ScreenReaderAnnouncer | null>(null);

  useEffect(() => {
    announcerRef.current = ScreenReaderAnnouncer.getInstance();
  }, []);

  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    announcerRef.current?.announce(message, priority);
  }, []);

  const announceNavigation = useCallback((pageName: string) => {
    announcerRef.current?.announceNavigation(pageName);
  }, []);

  const announceError = useCallback((error: string) => {
    announcerRef.current?.announceError(error);
  }, []);

  const announceSuccess = useCallback((message: string) => {
    announcerRef.current?.announceSuccess(message);
  }, []);

  const announceLoading = useCallback((isLoading: boolean, context?: string) => {
    announcerRef.current?.announceLoading(isLoading, context);
  }, []);

  return {
    announce,
    announceNavigation,
    announceError,
    announceSuccess,
    announceLoading,
  };
}

/**
 * Hook for focus trap (modals, dialogs)
 */
export function useFocusTrap(isActive: boolean) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isActive || !containerRef.current) return;

    // Store previous focus
    previousFocusRef.current = document.activeElement as HTMLElement;

    // Focus first element in container
    const focusableElements = KeyboardNav.getFocusableElements(containerRef.current);
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    }

    // Set up focus trap
    const cleanup = KeyboardNav.trapFocus(containerRef.current);

    // Restore focus on unmount
    return () => {
      cleanup();
      KeyboardNav.restoreFocus(previousFocusRef.current);
    };
  }, [isActive]);

  return containerRef;
}

/**
 * Hook for keyboard shortcuts
 */
export function useKeyboardShortcut(
  shortcutKey: string,
  callback: () => void,
  dependencies: any[] = []
) {
  useEffect(() => {
    if (!A11Y_CONFIG.keyboardShortcuts) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      KeyboardShortcuts.handle(event, shortcutKey, callback);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcutKey, callback, ...dependencies]);
}

/**
 * Hook for reduced motion preference
 */
export function useReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const getAnimationDuration = useCallback((defaultMs: number) => {
    return MotionPreference.getAnimationDuration(defaultMs);
  }, [prefersReducedMotion]);

  const shouldAnimate = useCallback(() => {
    return MotionPreference.shouldAnimate();
  }, [prefersReducedMotion]);

  return {
    prefersReducedMotion,
    getAnimationDuration,
    shouldAnimate,
  };
}

/**
 * Hook for managing focus on route changes
 */
export function useFocusOnRouteChange(pageName: string) {
  const { announceNavigation } = useAnnouncer();

  useEffect(() => {
    // Focus main content
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
      FocusManager.setFocus(mainContent, 100);
      mainContent.setAttribute('tabindex', '-1');
    }

    // Announce navigation
    announceNavigation(pageName);
  }, [pageName, announceNavigation]);
}

/**
 * Hook for form field accessibility
 */
export function useFormField(fieldName: string) {
  const [error, setError] = useState<string>('');
  const fieldId = useRef(`field-${fieldName}-${Math.random().toString(36).substr(2, 9)}`);
  const errorId = useRef(`error-${fieldId.current}`);
  const { announceError } = useAnnouncer();

  const setFieldError = useCallback((errorMessage: string) => {
    setError(errorMessage);
    if (errorMessage) {
      announceError(`${fieldName}: ${errorMessage}`);
    }
  }, [fieldName, announceError]);

  const clearError = useCallback(() => {
    setError('');
  }, []);

  const getFieldProps = useCallback(() => {
    return {
      id: fieldId.current,
      'aria-invalid': error ? ('true' as const) : ('false' as const),
      'aria-describedby': error ? errorId.current : undefined,
    };
  }, [error]);

  const getErrorProps = useCallback(() => {
    return {
      id: errorId.current,
      role: 'alert' as const,
      'aria-live': 'assertive' as const,
    };
  }, []);

  return {
    error,
    setError: setFieldError,
    clearError,
    fieldId: fieldId.current,
    errorId: errorId.current,
    getFieldProps,
    getErrorProps,
  };
}

/**
 * Hook for loading state announcements
 */
export function useLoadingAnnouncement(isLoading: boolean, context?: string) {
  const { announceLoading } = useAnnouncer();

  useEffect(() => {
    announceLoading(isLoading, context);
  }, [isLoading, context, announceLoading]);
}

/**
 * Hook for escape key handling
 */
export function useEscapeKey(callback: () => void, isEnabled = true) {
  useEffect(() => {
    if (!isEnabled) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        callback();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [callback, isEnabled]);
}

/**
 * Hook for auto-focusing elements
 */
export function useAutoFocus<T extends HTMLElement>(shouldFocus = true, delay = 0) {
  const ref = useRef<T>(null);

  useEffect(() => {
    if (shouldFocus && ref.current) {
      FocusManager.setFocus(ref.current, delay);
    }
  }, [shouldFocus, delay]);

  return ref;
}

/**
 * Hook for high contrast mode detection
 */
export function useHighContrast() {
  const [isHighContrast, setIsHighContrast] = useState(false);

  useEffect(() => {
    const highContrastQuery = window.matchMedia('(prefers-contrast: high), (prefers-contrast: more)');
    setIsHighContrast(highContrastQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setIsHighContrast(e.matches);
    };

    highContrastQuery.addEventListener('change', handleChange);
    return () => highContrastQuery.removeEventListener('change', handleChange);
  }, []);

  return isHighContrast;
}

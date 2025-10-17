"use client";

import React, { ReactNode } from "react";

type MessageType = "success" | "error" | "warning" | "info";

interface MessageBoxProps {
  type: MessageType;
  title?: string;
  message: string | ReactNode;
  icon?: ReactNode;
  onClose?: () => void;
  className?: string;
}

/**
 * MessageBox Component
 *
 * A styled message box for displaying success, error, warning, or info messages.
 *
 * @example
 * <MessageBox
 *   type="success"
 *   title="Success!"
 *   message="Your changes have been saved."
 * />
 */
const MessageBox = React.memo(function MessageBox({
  type,
  title,
  message,
  icon,
  onClose,
  className = ""
}: MessageBoxProps) {
  const getDefaultIcon = () => {
    switch (type) {
      case "success":
        return (
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case "error":
        return (
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case "warning":
        return (
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        );
      case "info":
        return (
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
    }
  };

  return (
    <div className={`message-box message-box-${type} ${className}`}>
      {icon || getDefaultIcon()}
      <div className="flex-1">
        {title && (
          <div className="font-semibold mb-1">{title}</div>
        )}
        <div className="text-sm text-white/80">{message}</div>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="flex-shrink-0 hover:opacity-70 transition-opacity"
          aria-label="Close"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
});

export default MessageBox;

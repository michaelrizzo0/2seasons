"use client";

import React from 'react';

type SpinnerSize = "sm" | "md" | "lg";

interface LoadingSpinnerProps {
  size?: SpinnerSize;
  className?: string;
  label?: string;
}

/**
 * LoadingSpinner Component
 *
 * A simple, animated loading spinner with size variants.
 *
 * @example
 * <LoadingSpinner />
 * <LoadingSpinner size="lg" label="Loading..." />
 */
const LoadingSpinner = React.memo(function LoadingSpinner({
  size = "md",
  className = "",
  label
}: LoadingSpinnerProps) {
  const sizeClass = size === "sm" ? "spinner-sm" : size === "lg" ? "spinner-lg" : "";

  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <div className={`spinner ${sizeClass}`} />
      {label && (
        <p className="text-sm text-white/60">{label}</p>
      )}
    </div>
  );
});

export default LoadingSpinner;

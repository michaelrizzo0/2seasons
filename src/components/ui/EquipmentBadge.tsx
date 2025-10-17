"use client";

import React from 'react';

export type EquipmentType =
  | "Furnace"
  | "AC"
  | "Heat Pump"
  | "Mini Split"
  | "Thermostat"
  | "Boiler"
  | "Water Heater"
  | "Air Handler";

interface EquipmentBadgeProps {
  type: EquipmentType;
  showIcon?: boolean;
  className?: string;
}

/**
 * EquipmentBadge Component
 *
 * A styled badge for displaying equipment types with color coding.
 *
 * @example
 * <EquipmentBadge type="Furnace" showIcon />
 * <EquipmentBadge type="AC" />
 */
const EquipmentBadge = React.memo(function EquipmentBadge({
  type,
  showIcon = true,
  className = ""
}: EquipmentBadgeProps) {
  const getEquipmentClass = () => {
    const normalized = type.toLowerCase().replace(" ", "-");
    switch (normalized) {
      case "furnace":
        return "equipment-furnace";
      case "ac":
        return "equipment-ac";
      case "heat-pump":
        return "equipment-heat-pump";
      case "mini-split":
        return "equipment-mini-split";
      case "thermostat":
        return "equipment-thermostat";
      default:
        return "status-scheduled"; // Default blue for other types
    }
  };

  const getIcon = () => {
    switch (type) {
      case "Furnace":
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
          </svg>
        );
      case "AC":
      case "Mini Split":
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
          </svg>
        );
      case "Heat Pump":
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        );
      case "Thermostat":
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      default:
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
          </svg>
        );
    }
  };

  return (
    <span className={`status-badge ${getEquipmentClass()} ${className}`}>
      {showIcon && getIcon()}
      {type}
    </span>
  );
});

export default EquipmentBadge;

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { EquipmentBadge } from "@/components/ui/Badge";
import { logger } from '@/lib/logger';
import type { Equipment } from "@/types/customer";

export default function EquipmentPage() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchEquipment = async () => {
      try {
        const response = await fetch("/api/customer/equipment");
        if (response.ok) {
          const data = await response.json();
          setEquipment(data.data || []);
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch equipment');
      } finally {
        setIsLoading(false);
      }
    };

    fetchEquipment();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-display text-gray-900 dark:text-white">My Equipment</h1>
        <p className="text-body text-gray-600 dark:text-gray-400 mt-1">
          View your HVAC equipment and maintenance records
        </p>
      </div>

      {/* Equipment List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="glass p-6 animate-pulse">
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-3"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
            </div>
          ))}
        </div>
      ) : equipment.length === 0 ? (
        <div className="glass p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
          </div>
          <p className="text-gray-600 dark:text-gray-400">No equipment registered yet</p>
          <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
            Equipment will appear here after your first service
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {equipment.map((item) => (
            <Link
              key={item.id}
              href={`/customer/equipment/${item.id}`}
              className="glass p-6 hover-lift"
            >
              <div className="flex items-start justify-between mb-4">
                <EquipmentBadge type={item.type as any} />
                {item.warranty_expires && new Date(item.warranty_expires) > new Date() && (
                  <span className="px-2 py-1 text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded">
                    Under Warranty
                  </span>
                )}
              </div>

              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {item.manufacturer} {item.model}
              </h3>

              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                {item.serial_number && (
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Serial:</span>
                    <span>{item.serial_number}</span>
                  </div>
                )}
                {item.installation_date && (
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Installed:</span>
                    <span>{new Date(item.installation_date).toLocaleDateString()}</span>
                  </div>
                )}
                {item.location && (
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Location:</span>
                    <span>{item.location}</span>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

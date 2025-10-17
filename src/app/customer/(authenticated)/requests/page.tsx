"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { StatusBadge, Badge } from "@/components/ui/Badge";
import { EmergencyBadge } from "@/components/ui/EmergencyBadge";
import { logger } from '@/lib/logger';
import type { ServiceRequest } from "@/types/customer";

export default function RequestsPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const response = await fetch("/api/customer/requests");
        if (response.ok) {
          const data = await response.json();
          setRequests(data.data || []);
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch requests');
      } finally {
        setIsLoading(false);
      }
    };

    fetchRequests();
  }, []);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "emergency": return "error";
      case "high": return "warning";
      case "medium": return "info";
      default: return "default";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-display text-gray-900 dark:text-white">Service Requests</h1>
          <p className="text-body text-gray-600 dark:text-gray-400 mt-1">Track your service requests and messages</p>
        </div>
        <Link
          href="/customer/book-service"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
        >
          New Request
        </Link>
      </div>

      {/* Requests List */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass p-6 animate-pulse">
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-3"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
            </div>
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="glass p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-4">No service requests yet</p>
          <Link
            href="/customer/book-service"
            className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
          >
            Create Your First Request
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => (
            <Link
              key={request.id}
              href={`/customer/requests/${request.id}`}
              className="glass p-6 hover-lift block"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{request.title}</h3>
                    {request.priority === "emergency" && <EmergencyBadge isEmergency={true} variant="badge" size="sm" />}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{request.description}</p>
                </div>
                <div className="flex flex-col items-end gap-2 ml-4">
                  <StatusBadge status={request.status as any} />
                  <Badge variant={getPriorityColor(request.priority) as any} style="subtle" size="sm">
                    {request.priority.toUpperCase()}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400 mt-3">
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                  {request.category}
                </div>
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {new Date(request.created_at).toLocaleDateString()}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

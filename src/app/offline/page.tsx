/**
 * Offline Page
 * Displayed when user navigates while offline and no cached page exists
 */

import { WifiOff, RefreshCcw, Home } from 'lucide-react';
import Link from 'next/link';

export const metadata = {
  title: 'Offline - 2Seasons HVAC',
  description: 'You are currently offline',
};

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Glass morphism card */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 text-center">
          {/* Icon */}
          <div className="mb-6 flex justify-center">
            <div className="p-4 bg-red-500/20 rounded-full">
              <WifiOff className="w-12 h-12 text-red-300" />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold text-white mb-3">
            You&apos;re Offline
          </h1>

          {/* Description */}
          <p className="text-white/70 mb-6">
            This page isn&apos;t available offline. Check your internet connection and try again.
          </p>

          {/* Status */}
          <div className="mb-8 p-4 bg-white/5 rounded-lg border border-white/10">
            <div className="text-sm text-white/90">
              <div className="flex items-center justify-center gap-2 mb-2">
                <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse" />
                <span>No Internet Connection</span>
              </div>
              <p className="text-xs text-white/60">
                You can still access cached pages and data
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <button
              onClick={() => window.location.reload()}
              className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCcw className="w-4 h-4" />
              Try Again
            </button>

            <Link
              href="/employee"
              className="w-full px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2 border border-white/20"
            >
              <Home className="w-4 h-4" />
              Go to Dashboard
            </Link>
          </div>

          {/* Tips */}
          <div className="mt-8 pt-6 border-t border-white/10">
            <h3 className="text-sm font-medium text-white mb-3">
              Working Offline
            </h3>
            <ul className="text-xs text-white/60 space-y-2 text-left">
              <li className="flex items-start gap-2">
                <span className="text-blue-300">•</span>
                <span>Your recent bookings are cached and available offline</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-300">•</span>
                <span>Changes will automatically sync when you&apos;re back online</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-300">•</span>
                <span>Photos are queued and will upload automatically</span>
              </li>
            </ul>
          </div>
        </div>

        {/* 2Seasons Branding */}
        <div className="mt-6 text-center">
          <p className="text-white/40 text-sm">
            2Seasons HVAC Employee Portal
          </p>
        </div>
      </div>
    </div>
  );
}

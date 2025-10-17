/**
 * Sync Status Page
 * Detailed view of offline sync status and pending items
 */

import { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { SyncStatus } from '@/components/offline/SyncStatus';

export const metadata: Metadata = {
  title: 'Sync Status - Employee Portal',
  description: 'View offline sync status and pending items',
};

export default function SyncStatusPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/employee"
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white">Sync Status</h1>
            <p className="text-white/70 text-sm mt-1">
              Monitor offline changes and photo uploads
            </p>
          </div>
        </div>
      </div>

      {/* Sync Status Component */}
      <SyncStatus />

      {/* Info Card */}
      <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">
          How Offline Mode Works
        </h2>
        <div className="space-y-3 text-sm text-white/80">
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-blue-400 text-xs font-bold">1</span>
            </div>
            <div>
              <div className="font-medium text-white mb-1">
                Automatic Caching
              </div>
              <p className="text-white/70">
                Your recent bookings and customer data are automatically cached for offline access.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-blue-400 text-xs font-bold">2</span>
            </div>
            <div>
              <div className="font-medium text-white mb-1">
                Offline Actions
              </div>
              <p className="text-white/70">
                When offline, your actions are queued and will sync automatically when you&apos;re back online.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-blue-400 text-xs font-bold">3</span>
            </div>
            <div>
              <div className="font-medium text-white mb-1">
                Photo Uploads
              </div>
              <p className="text-white/70">
                Photos are stored locally and uploaded in the background when you have a connection.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-blue-400 text-xs font-bold">4</span>
            </div>
            <div>
              <div className="font-medium text-white mb-1">
                Background Sync
              </div>
              <p className="text-white/70">
                Even if you close the app, pending items will sync automatically when online.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tips */}
      <div className="bg-blue-500/20 backdrop-blur-md rounded-xl border border-blue-500/30 p-6">
        <h3 className="text-sm font-semibold text-white mb-3">
          💡 Tips for Working Offline
        </h3>
        <ul className="space-y-2 text-sm text-white/80">
          <li className="flex items-start gap-2">
            <span className="text-blue-300 mt-0.5">•</span>
            <span>
              Load your bookings before going to an area with poor signal
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-300 mt-0.5">•</span>
            <span>
              Photos can be large - connect to Wi-Fi for faster uploads
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-300 mt-0.5">•</span>
            <span>
              Check this page before heading out to ensure all items are synced
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-300 mt-0.5">•</span>
            <span>
              The offline indicator in the bottom-right shows your sync status
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}

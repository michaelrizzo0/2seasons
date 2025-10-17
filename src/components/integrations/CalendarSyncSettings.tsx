'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { logger } from '@/lib/logger';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Loader2,
  Settings,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Calendar,
  ArrowLeftRight,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

interface SyncSettings {
  sync_enabled: boolean;
  auto_sync: boolean;
  sync_direction: 'bidirectional' | 'to_google' | 'from_google';
  sync_past_days: number;
  sync_future_days: number;
}

interface SyncLog {
  id: string;
  sync_type: string;
  sync_direction: string;
  status: string;
  events_synced: number;
  events_created: number;
  events_updated: number;
  events_deleted: number;
  errors_count: number;
  error_details: any;
  duration_ms: number;
  started_at: string;
  completed_at: string;
}

interface SyncStats {
  total: number;
  synced: number;
  pending: number;
  error: number;
  conflict: number;
}

export function CalendarSyncSettings() {
  const [settings, setSettings] = useState<SyncSettings>({
    sync_enabled: true,
    auto_sync: true,
    sync_direction: 'bidirectional',
    sync_past_days: 7,
    sync_future_days: 90,
  });
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [stats, setStats] = useState<SyncStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      // Load sync status and settings
      const syncResponse = await fetch('/api/integrations/google/sync');
      if (syncResponse.ok) {
        const syncData = await syncResponse.json();
        setSyncLogs(syncData.recentSyncs || []);
      }

      // Load events and stats
      const eventsResponse = await fetch('/api/integrations/google/events');
      if (eventsResponse.ok) {
        const eventsData = await eventsResponse.json();
        if (eventsData.connection) {
          setSettings({
            sync_enabled: eventsData.connection.syncEnabled,
            auto_sync: eventsData.connection.autoSync || true,
            sync_direction: eventsData.connection.syncDirection || 'bidirectional',
            sync_past_days: eventsData.connection.syncPastDays || 7,
            sync_future_days: eventsData.connection.syncFutureDays || 90,
          });
        }
        setStats(eventsData.stats);
      }
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error loading data');
      setError('Failed to load sync settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    try {
      setSyncing(true);
      setError(null);
      setSuccess(null);

      const response = await fetch('/api/integrations/google/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          direction: settings.sync_direction,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Sync failed');
      }

      const result = await response.json();
      setSuccess(
        `Sync completed: ${result.result.eventsSynced} events synced (${result.result.eventsCreated} created, ${result.result.eventsUpdated} updated)`
      );

      // Reload data
      await loadData();
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error syncing');
      setError(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleSync = async (enabled: boolean) => {
    try {
      const response = await fetch('/api/integrations/google/disconnect/pause', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paused: !enabled,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update sync status');
      }

      setSettings((prev) => ({ ...prev, sync_enabled: enabled }));
      setSuccess(enabled ? 'Sync enabled' : 'Sync paused');
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error toggling sync');
      setError('Failed to update sync status');
    }
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    const seconds = Math.floor(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ${seconds % 60}s`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  };

  const getSyncDirectionIcon = (direction: string) => {
    switch (direction) {
      case 'bidirectional':
        return <ArrowLeftRight className="h-4 w-4" />;
      case 'to_google':
        return <ArrowRight className="h-4 w-4" />;
      case 'from_google':
        return <ArrowLeft className="h-4 w-4" />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Settings className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle>Sync Settings</CardTitle>
              <CardDescription>
                Configure how bookings sync with Google Calendar
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="sync-enabled">Enable Sync</Label>
                <p className="text-sm text-muted-foreground">
                  Turn calendar synchronization on or off
                </p>
              </div>
              <Switch
                id="sync-enabled"
                checked={settings.sync_enabled}
                onCheckedChange={handleToggleSync}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="auto-sync">Auto Sync</Label>
                <p className="text-sm text-muted-foreground">
                  Automatically sync changes every 15 minutes
                </p>
              </div>
              <Switch
                id="auto-sync"
                checked={settings.auto_sync}
                onCheckedChange={(checked) =>
                  setSettings((prev) => ({ ...prev, auto_sync: checked }))
                }
                disabled={!settings.sync_enabled}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sync-direction">Sync Direction</Label>
              <Select
                value={settings.sync_direction}
                onValueChange={(value: any) =>
                  setSettings((prev) => ({ ...prev, sync_direction: value }))
                }
                disabled={!settings.sync_enabled}
              >
                <SelectTrigger id="sync-direction">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bidirectional">
                    <div className="flex items-center gap-2">
                      <ArrowLeftRight className="h-4 w-4" />
                      Bidirectional (Both Ways)
                    </div>
                  </SelectItem>
                  <SelectItem value="to_google">
                    <div className="flex items-center gap-2">
                      <ArrowRight className="h-4 w-4" />
                      To Google Calendar Only
                    </div>
                  </SelectItem>
                  <SelectItem value="from_google">
                    <div className="flex items-center gap-2">
                      <ArrowLeft className="h-4 w-4" />
                      From Google Calendar Only
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                Choose how changes should sync between platforms
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sync-past">Sync Past Days</Label>
                <Select
                  value={settings.sync_past_days.toString()}
                  onValueChange={(value) =>
                    setSettings((prev) => ({
                      ...prev,
                      sync_past_days: parseInt(value),
                    }))
                  }
                  disabled={!settings.sync_enabled}
                >
                  <SelectTrigger id="sync-past">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">7 days</SelectItem>
                    <SelectItem value="14">14 days</SelectItem>
                    <SelectItem value="30">30 days</SelectItem>
                    <SelectItem value="60">60 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sync-future">Sync Future Days</Label>
                <Select
                  value={settings.sync_future_days.toString()}
                  onValueChange={(value) =>
                    setSettings((prev) => ({
                      ...prev,
                      sync_future_days: parseInt(value),
                    }))
                  }
                  disabled={!settings.sync_enabled}
                >
                  <SelectTrigger id="sync-future">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 days</SelectItem>
                    <SelectItem value="60">60 days</SelectItem>
                    <SelectItem value="90">90 days</SelectItem>
                    <SelectItem value="180">180 days</SelectItem>
                    <SelectItem value="365">365 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {stats && (
            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <h4 className="mb-3 font-medium text-sm">Sync Statistics</h4>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <div className="text-center">
                  <div className="text-2xl font-bold">{stats.total}</div>
                  <div className="text-xs text-muted-foreground">Total</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {stats.synced}
                  </div>
                  <div className="text-xs text-muted-foreground">Synced</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">
                    {stats.pending}
                  </div>
                  <div className="text-xs text-muted-foreground">Pending</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">
                    {stats.error}
                  </div>
                  <div className="text-xs text-muted-foreground">Errors</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">
                    {stats.conflict}
                  </div>
                  <div className="text-xs text-muted-foreground">Conflicts</div>
                </div>
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter>
          <Button
            onClick={handleSync}
            disabled={syncing || !settings.sync_enabled}
            className="w-full sm:w-auto"
          >
            {syncing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <RefreshCw className="mr-2 h-4 w-4" />
            Sync Now
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sync History</CardTitle>
          <CardDescription>Recent synchronization activity</CardDescription>
        </CardHeader>
        <CardContent>
          {syncLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Calendar className="mb-4 h-12 w-12 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                No sync history yet. Click "Sync Now" to start.
              </p>
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
              <div className="space-y-3">
                {syncLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-4 rounded-lg border border-border p-3"
                  >
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            log.status === 'success'
                              ? 'default'
                              : log.status === 'partial'
                              ? 'secondary'
                              : 'destructive'
                          }
                        >
                          {log.status}
                        </Badge>
                        <Badge variant="outline">
                          {getSyncDirectionIcon(log.sync_direction)}
                          <span className="ml-1">{log.sync_type}</span>
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(log.started_at)}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-muted-foreground">
                          {log.events_synced} synced
                        </span>
                        {log.events_created > 0 && (
                          <span className="text-green-600">
                            {log.events_created} created
                          </span>
                        )}
                        {log.events_updated > 0 && (
                          <span className="text-blue-600">
                            {log.events_updated} updated
                          </span>
                        )}
                        {log.events_deleted > 0 && (
                          <span className="text-red-600">
                            {log.events_deleted} deleted
                          </span>
                        )}
                      </div>

                      {log.errors_count > 0 && (
                        <p className="text-sm text-red-600">
                          {log.errors_count} error{log.errors_count !== 1 ? 's' : ''}
                        </p>
                      )}
                    </div>

                    <div className="text-right">
                      <div className="text-sm font-medium">
                        {formatDuration(log.duration_ms)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

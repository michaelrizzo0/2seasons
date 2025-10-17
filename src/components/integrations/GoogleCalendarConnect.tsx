'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Loader2, Calendar, CheckCircle2, XCircle, AlertCircle, ExternalLink } from 'lucide-react';
import { logger } from '@/lib/logger';

interface GoogleCalendarConnection {
  id: string;
  google_email: string;
  google_calendar_id: string;
  sync_enabled: boolean;
  auto_sync: boolean;
  connection_status: 'active' | 'expired' | 'revoked' | 'error';
  last_sync_at: string | null;
  last_sync_status: 'success' | 'partial' | 'failed' | null;
  last_error: string | null;
}

export function GoogleCalendarConnect() {
  const [connection, setConnection] = useState<GoogleCalendarConnection | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadConnection();
  }, []);

  const loadConnection = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/integrations/google/sync');

      if (response.ok) {
        const data = await response.json();
        if (data.connection) {
          // Connection exists, fetch full details
          const detailsResponse = await fetch('/api/integrations/google/events');
          if (detailsResponse.ok) {
            const detailsData = await detailsResponse.json();
            setConnection(detailsData.connection as any);
          }
        }
      } else if (response.status !== 404) {
        logger.error('Failed to load connection');
      }
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error loading connection');
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async () => {
    try {
      setConnecting(true);
      setError(null);

      // Redirect to OAuth flow
      window.location.href = '/api/integrations/google/auth';
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error initiating connection');
      setError('Failed to initiate Google Calendar connection');
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect Google Calendar? This will stop all sync operations.')) {
      return;
    }

    try {
      setDisconnecting(true);
      setError(null);

      const response = await fetch('/api/integrations/google/disconnect', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          removeEvents: false, // Keep events in Google Calendar
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to disconnect');
      }

      setSuccess('Google Calendar disconnected successfully');
      setConnection(null);
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error disconnecting');
      setError(err instanceof Error ? err.message : 'Failed to disconnect');
    } finally {
      setDisconnecting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: any; label: string; icon: any }> = {
      active: {
        variant: 'default',
        label: 'Connected',
        icon: CheckCircle2,
      },
      expired: {
        variant: 'destructive',
        label: 'Expired',
        icon: XCircle,
      },
      revoked: {
        variant: 'destructive',
        label: 'Revoked',
        icon: XCircle,
      },
      error: {
        variant: 'destructive',
        label: 'Error',
        icon: AlertCircle,
      },
    };

    const config = variants[status] || variants.error;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant as any} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const formatLastSync = (lastSyncAt: string | null) => {
    if (!lastSyncAt) return 'Never';

    const date = new Date(lastSyncAt);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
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
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle>Google Calendar</CardTitle>
              <CardDescription>
                Sync your bookings with Google Calendar
              </CardDescription>
            </div>
          </div>
          {connection && getStatusBadge(connection.connection_status)}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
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

        {connection ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Connected Account</span>
                <span className="font-medium">{connection.google_email}</span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Calendar ID</span>
                <span className="font-mono text-xs">{connection.google_calendar_id}</span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Last Sync</span>
                <span className="font-medium">
                  {formatLastSync(connection.last_sync_at)}
                  {connection.last_sync_status && (
                    <Badge
                      variant={
                        connection.last_sync_status === 'success'
                          ? 'default'
                          : connection.last_sync_status === 'partial'
                          ? 'secondary'
                          : 'destructive'
                      }
                      className="ml-2"
                    >
                      {connection.last_sync_status}
                    </Badge>
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Auto Sync</span>
                <Badge variant={connection.auto_sync ? 'default' : 'secondary'}>
                  {connection.auto_sync ? 'Enabled' : 'Disabled'}
                </Badge>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Sync Status</span>
                <Badge variant={connection.sync_enabled ? 'default' : 'secondary'}>
                  {connection.sync_enabled ? 'Active' : 'Paused'}
                </Badge>
              </div>
            </div>

            {connection.last_error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{connection.last_error}</AlertDescription>
              </Alert>
            )}

            {connection.connection_status === 'expired' && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Your connection has expired. Please reconnect to continue syncing.
                </AlertDescription>
              </Alert>
            )}

            {connection.connection_status === 'revoked' && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Access to your Google Calendar has been revoked. Please reconnect.
                </AlertDescription>
              </Alert>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Connect your Google Calendar to automatically sync bookings and appointments.
              When connected, your scheduled bookings will appear in your Google Calendar,
              and you can manage them from either platform.
            </p>

            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <h4 className="mb-2 font-medium text-sm">Features:</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  Two-way sync between bookings and calendar
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  Automatic updates when bookings change
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  Customer information in event details
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  Color-coded by booking status
                </li>
              </ul>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex justify-between gap-2">
        {connection ? (
          <>
            <Button
              variant="outline"
              onClick={handleDisconnect}
              disabled={disconnecting}
            >
              {disconnecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Disconnect
            </Button>
            <Button
              variant="outline"
              onClick={() => window.open('https://calendar.google.com', '_blank')}
            >
              Open Calendar
              <ExternalLink className="ml-2 h-4 w-4" />
            </Button>
          </>
        ) : (
          <Button
            onClick={handleConnect}
            disabled={connecting}
            className="w-full"
          >
            {connecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Connect Google Calendar
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

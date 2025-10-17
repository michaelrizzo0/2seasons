'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { GoogleCalendarConnect } from '@/components/integrations/GoogleCalendarConnect';
import { CalendarSyncSettings } from '@/components/integrations/CalendarSyncSettings';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle2, AlertCircle, Calendar, Settings, List } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { logger } from '@/lib/logger';

interface SyncedEvent {
  id: string;
  bookingId: string;
  googleEventId: string;
  syncStatus: string;
  lastSyncedAt: string;
  booking: {
    id: string;
    preferredDate: string;
    status: string;
    service: {
      name: string;
    };
    client: {
      name: string;
      email: string;
    };
    address: {
      street: string;
      city: string;
      state: string;
    };
  };
}

export default function CalendarIntegrationPage() {
  const searchParams = useSearchParams();
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'loading'>('loading');
  const [syncedEvents, setSyncedEvents] = useState<SyncedEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    // Check for OAuth callback parameters
    const oauthError = searchParams?.get('error');
    const oauthSuccess = searchParams?.get('success');

    if (oauthError) {
      setError(getErrorMessage(oauthError));
    }

    if (oauthSuccess === 'connected') {
      setSuccess('Google Calendar connected successfully!');
    }

    // Check connection status
    checkConnectionStatus();
    loadSyncedEvents();
  }, [searchParams]);

  const getErrorMessage = (errorCode: string): string => {
    const errorMessages: Record<string, string> = {
      access_denied: 'You denied access to Google Calendar',
      missing_parameters: 'OAuth parameters missing',
      invalid_state: 'Invalid OAuth state parameter',
      user_mismatch: 'User mismatch in OAuth flow',
      token_exchange_failed: 'Failed to exchange authorization code for tokens',
      user_info_failed: 'Failed to get user information from Google',
      callback_failed: 'OAuth callback failed',
    };

    return errorMessages[errorCode] || `Connection error: ${errorCode}`;
  };

  const checkConnectionStatus = async () => {
    try {
      const response = await fetch('/api/integrations/google/sync');
      if (response.ok) {
        const data = await response.json();
        setConnectionStatus(data.connection ? 'connected' : 'disconnected');
      } else if (response.status === 404) {
        setConnectionStatus('disconnected');
      }
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error checking connection status');
      setConnectionStatus('disconnected');
    }
  };

  const loadSyncedEvents = async () => {
    try {
      const response = await fetch('/api/integrations/google/events?limit=50');
      if (response.ok) {
        const data = await response.json();
        setSyncedEvents(data.events || []);
      }
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error loading synced events');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  };

  const getSyncStatusBadge = (status: string) => {
    const variants: Record<string, { variant: any; label: string }> = {
      synced: { variant: 'default', label: 'Synced' },
      pending: { variant: 'secondary', label: 'Pending' },
      error: { variant: 'destructive', label: 'Error' },
      conflict: { variant: 'destructive', label: 'Conflict' },
    };

    const config = variants[status] || variants.synced;

    return (
      <Badge variant={config.variant as any}>
        {config.label}
      </Badge>
    );
  };

  const getBookingStatusBadge = (status: string) => {
    const variants: Record<string, { variant: any; label: string }> = {
      pending: { variant: 'secondary', label: 'Pending' },
      confirmed: { variant: 'default', label: 'Confirmed' },
      scheduled: { variant: 'default', label: 'Scheduled' },
      in_progress: { variant: 'default', label: 'In Progress' },
      completed: { variant: 'default', label: 'Completed' },
      cancelled: { variant: 'destructive', label: 'Cancelled' },
    };

    const config = variants[status] || variants.pending;

    return (
      <Badge variant={config.variant as any}>
        {config.label}
      </Badge>
    );
  };

  return (
    <div className="container mx-auto space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Calendar Integration</h1>
        <p className="text-muted-foreground">
          Connect and sync your bookings with Google Calendar
        </p>
      </div>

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

      <Tabs defaultValue="connection" className="space-y-6">
        <TabsList>
          <TabsTrigger value="connection" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Connection
          </TabsTrigger>
          <TabsTrigger
            value="settings"
            className="flex items-center gap-2"
            disabled={connectionStatus !== 'connected'}
          >
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
          <TabsTrigger
            value="events"
            className="flex items-center gap-2"
            disabled={connectionStatus !== 'connected'}
          >
            <List className="h-4 w-4" />
            Synced Events
            {syncedEvents.length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {syncedEvents.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="connection" className="space-y-6">
          <GoogleCalendarConnect />

          <Card>
            <CardHeader>
              <CardTitle>How It Works</CardTitle>
              <CardDescription>
                Understanding Google Calendar sync
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    1
                  </div>
                  <div>
                    <h4 className="font-medium">Connect Your Calendar</h4>
                    <p className="text-sm text-muted-foreground">
                      Authorize access to your Google Calendar to enable synchronization
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    2
                  </div>
                  <div>
                    <h4 className="font-medium">Automatic Sync</h4>
                    <p className="text-sm text-muted-foreground">
                      Bookings are automatically synced every 15 minutes when auto-sync is enabled
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    3
                  </div>
                  <div>
                    <h4 className="font-medium">Two-Way Updates</h4>
                    <p className="text-sm text-muted-foreground">
                      Changes made in either system are reflected in the other (based on sync direction settings)
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    4
                  </div>
                  <div>
                    <h4 className="font-medium">Rich Event Details</h4>
                    <p className="text-sm text-muted-foreground">
                      Calendar events include customer information, service details, and location
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <CalendarSyncSettings />
        </TabsContent>

        <TabsContent value="events" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Synced Events</CardTitle>
              <CardDescription>
                Bookings synchronized with Google Calendar
              </CardDescription>
            </CardHeader>
            <CardContent>
              {syncedEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Calendar className="mb-4 h-12 w-12 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">
                    No synced events yet. Create some bookings to see them here.
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-[600px]">
                  <div className="space-y-3">
                    {syncedEvents.map((event) => (
                      <div
                        key={event.id}
                        className="flex items-start justify-between gap-4 rounded-lg border border-border p-4"
                      >
                        <div className="flex-1 space-y-2">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-medium">
                                {event.booking.service.name}
                              </h4>
                              <p className="text-sm text-muted-foreground">
                                {event.booking.client.name}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              {getSyncStatusBadge(event.syncStatus)}
                              {getBookingStatusBadge(event.booking.status)}
                            </div>
                          </div>

                          <div className="space-y-1 text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Calendar className="h-4 w-4" />
                              {formatDate(event.booking.preferredDate)}
                            </div>
                            <div className="text-muted-foreground">
                              {event.booking.address.street}, {event.booking.address.city},{' '}
                              {event.booking.address.state}
                            </div>
                          </div>

                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span>Booking ID: {event.bookingId.slice(0, 8)}</span>
                            <span>Last Synced: {formatDate(event.lastSyncedAt)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

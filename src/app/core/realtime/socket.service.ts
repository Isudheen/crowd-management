import { computed, effect, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { io, ManagerOptions, Socket, SocketOptions } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { AlertEvent, LiveOccupancyEvent } from '../models/api.models';
import { SiteService } from '../sites/site.service';

export type SocketStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export type SocketFactory = (uri: string, opts?: Partial<ManagerOptions & SocketOptions>) => Socket;

interface CachedOccupancy {
  event: LiveOccupancyEvent;
  receivedAt: number;
}

/** Injection token allowing Socket.IO client creation to be overridden in tests. */
export const SOCKET_IO_FACTORY = new InjectionToken<SocketFactory>('SOCKET_IO_FACTORY', {
  providedIn: 'root',
  factory: () => io,
});

const MAX_ALERTS = 50;
const LIVE_STALE_MS = 60_000;
const FRESHNESS_TICK_MS = 15_000;

@Injectable({ providedIn: 'root' })
export class SocketService {
  private readonly authService = inject(AuthService);
  private readonly siteService = inject(SiteService);
  private readonly socketFactory = inject(SOCKET_IO_FACTORY);

  private readonly statusSignal = signal<SocketStatus>('disconnected');
  private readonly occupancyBySiteSignal = signal<Record<string, CachedOccupancy>>({});
  private readonly alertsSignal = signal<AlertEvent[]>([]);
  private readonly unreadCountSignal = signal(0);
  private readonly drawerOpenSignal = signal(false);
  private readonly freshnessNow = signal(Date.now());

  /** Current Socket.IO connection state. */
  readonly status = this.statusSignal.asReadonly();

  /** Recent entry/exit alert events ordered newest first. */
  readonly alerts = this.alertsSignal.asReadonly();

  /** Count of alerts received while the drawer was closed. */
  readonly unreadCount = this.unreadCountSignal.asReadonly();

  /** Whether the alerts slide-over drawer is open. */
  readonly drawerOpen = this.drawerOpenSignal.asReadonly();

  /** Latest non-stale live occupancy payload for the selected site while connected. */
  readonly liveOccupancyForSelectedSite = computed<LiveOccupancyEvent | null>(() => {
    const siteId = this.siteService.selectedSiteId();
    if (!siteId || this.statusSignal() !== 'connected') {
      return null;
    }
    const cached = this.occupancyBySiteSignal()[siteId];
    if (!cached) {
      return null;
    }
    return this.freshnessNow() - cached.receivedAt <= LIVE_STALE_MS ? cached.event : null;
  });

  /** Alerts filtered to the currently selected site. */
  readonly filteredAlerts = computed<AlertEvent[]>(() => {
    const siteId = this.siteService.selectedSiteId();
    const all = this.alertsSignal();
    return siteId ? all.filter((a) => a.siteId === siteId) : all;
  });

  constructor() {
    effect((onCleanup) => {
      const token = this.authService.token();
      const authenticated = this.authService.isAuthenticated();

      if (!authenticated || !token) {
        this.statusSignal.set('disconnected');
        this.occupancyBySiteSignal.set({});
        this.alertsSignal.set([]);
        this.unreadCountSignal.set(0);
        this.drawerOpenSignal.set(false);
        return;
      }

      this.statusSignal.set('connecting');
      const socket = this.socketFactory(environment.socketUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
      });

      const freshnessTimer = setInterval(() => {
        this.freshnessNow.set(Date.now());
      }, FRESHNESS_TICK_MS);

      socket.on('connect', () => {
        this.freshnessNow.set(Date.now());
        this.statusSignal.set('connected');
      });

      socket.on('disconnect', () => {
        this.statusSignal.set('disconnected');
      });

      socket.on('connect_error', () => {
        this.statusSignal.set('error');
      });

      socket.on('live_occupancy', (payload: LiveOccupancyEvent) => {
        if (!payload?.siteId) {
          return;
        }
        const now = Date.now();
        this.freshnessNow.set(now);
        this.occupancyBySiteSignal.update((current) => ({
          ...current,
          [payload.siteId]: { event: payload, receivedAt: now },
        }));
      });

      socket.on('alert', (payload: AlertEvent) => {
        if (!payload?.eventId) {
          return;
        }
        this.alertsSignal.update((current) => [payload, ...current].slice(0, MAX_ALERTS));
        if (!this.drawerOpenSignal()) {
          this.unreadCountSignal.update((n) => n + 1);
        }
      });

      onCleanup(() => {
        clearInterval(freshnessTimer);
        socket.disconnect();
      });
    });
  }

  /** Opens the alerts drawer and resets the unread badge counter. */
  openDrawer(): void {
    this.drawerOpenSignal.set(true);
    this.unreadCountSignal.set(0);
  }

  /** Closes the alerts drawer. */
  closeDrawer(): void {
    this.drawerOpenSignal.set(false);
  }

  /** Toggles the alerts drawer open or closed. */
  toggleDrawer(): void {
    if (this.drawerOpenSignal()) {
      this.closeDrawer();
    } else {
      this.openDrawer();
    }
  }

  /** Removes all buffered alerts and resets the unread counter. */
  clearAlerts(): void {
    this.alertsSignal.set([]);
    this.unreadCountSignal.set(0);
  }
}

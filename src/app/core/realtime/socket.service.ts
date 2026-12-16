import { computed, effect, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { io, ManagerOptions, Socket, SocketOptions } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { AlertEvent, LiveOccupancyEvent } from '../models/api.models';
import { SiteService } from '../sites/site.service';

export type SocketStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export type SocketFactory = (
  uri: string,
  opts?: Partial<ManagerOptions & SocketOptions>,
) => Socket;

export const SOCKET_IO_FACTORY = new InjectionToken<SocketFactory>('SOCKET_IO_FACTORY', {
  providedIn: 'root',
  factory: () => io,
});

const MAX_ALERTS = 50;

@Injectable({ providedIn: 'root' })
export class SocketService {
  private readonly authService = inject(AuthService);
  private readonly siteService = inject(SiteService);
  private readonly socketFactory = inject(SOCKET_IO_FACTORY);

  private readonly statusSignal = signal<SocketStatus>('disconnected');
  private readonly occupancyBySiteSignal = signal<Record<string, LiveOccupancyEvent>>({});
  private readonly alertsSignal = signal<AlertEvent[]>([]);
  private readonly unreadCountSignal = signal(0);
  private readonly drawerOpenSignal = signal(false);

  readonly status = this.statusSignal.asReadonly();
  readonly alerts = this.alertsSignal.asReadonly();
  readonly unreadCount = this.unreadCountSignal.asReadonly();
  readonly drawerOpen = this.drawerOpenSignal.asReadonly();

  readonly liveOccupancyForSelectedSite = computed<LiveOccupancyEvent | null>(() => {
    const siteId = this.siteService.selectedSiteId();
    if (!siteId) {
      return null;
    }
    return this.occupancyBySiteSignal()[siteId] ?? null;
  });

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

      socket.on('connect', () => {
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
        this.occupancyBySiteSignal.update((current) => ({
          ...current,
          [payload.siteId]: payload,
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
        socket.disconnect();
      });
    });
  }

  openDrawer(): void {
    this.drawerOpenSignal.set(true);
    this.unreadCountSignal.set(0);
  }

  closeDrawer(): void {
    this.drawerOpenSignal.set(false);
  }

  toggleDrawer(): void {
    if (this.drawerOpenSignal()) {
      this.closeDrawer();
    } else {
      this.openDrawer();
    }
  }

  clearAlerts(): void {
    this.alertsSignal.set([]);
    this.unreadCountSignal.set(0);
  }
}

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Socket } from 'socket.io-client';
import { vi } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { AlertEvent, LiveOccupancyEvent } from '../models/api.models';
import { SiteService } from '../sites/site.service';
import { SOCKET_IO_FACTORY, SocketFactory, SocketService } from './socket.service';

class FakeSocket {
  private readonly handlers = new Map<string, ((...args: unknown[]) => void)[]>();
  readonly disconnect = vi.fn();

  on(event: string, cb: (...args: unknown[]) => void): this {
    const existing = this.handlers.get(event) ?? [];
    existing.push(cb);
    this.handlers.set(event, existing);
    return this;
  }

  emitServer(event: string, payload?: unknown): void {
    for (const cb of this.handlers.get(event) ?? []) {
      cb(payload);
    }
  }
}

describe('SocketService', () => {
  let token: ReturnType<typeof signal<string | null>>;
  let isAuthenticated: ReturnType<typeof signal<boolean>>;
  let selectedSiteId: ReturnType<typeof signal<string | null>>;
  let fakeSocket: FakeSocket;
  let factoryMock: ReturnType<typeof vi.fn<SocketFactory>>;

  beforeEach(() => {
    token = signal<string | null>(null);
    isAuthenticated = signal(false);
    selectedSiteId = signal<string | null>('site-1');
    fakeSocket = new FakeSocket();
    factoryMock = vi.fn<SocketFactory>(() => fakeSocket as unknown as Socket);

    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: {
            token: token.asReadonly(),
            isAuthenticated: isAuthenticated.asReadonly(),
          },
        },
        {
          provide: SiteService,
          useValue: {
            selectedSiteId: selectedSiteId.asReadonly(),
          },
        },
        {
          provide: SOCKET_IO_FACTORY,
          useValue: factoryMock,
        },
      ],
    });
  });

  it('does not connect when unauthenticated', () => {
    const service = TestBed.inject(SocketService);
    TestBed.tick();

    expect(factoryMock).not.toHaveBeenCalled();
    expect(service.status()).toBe('disconnected');
  });

  it('connects with JWT, updates live occupancy and alerts, and disconnects on logout', () => {
    token.set('jwt-abc');
    isAuthenticated.set(true);

    const service = TestBed.inject(SocketService);
    TestBed.tick();

    expect(factoryMock).toHaveBeenCalledWith(expect.any(String), {
      auth: { token: 'jwt-abc' },
      transports: ['websocket', 'polling'],
    });
    expect(service.status()).toBe('connecting');

    fakeSocket.emitServer('connect');
    expect(service.status()).toBe('connected');

    const occupancy: LiveOccupancyEvent = {
      ts: 1000,
      siteId: 'site-1',
      siteOccupancy: 142,
      zoneId: 'z-1',
      zoneOccupancy: 48,
      genderCount: { male: 74, female: 68 },
    };
    fakeSocket.emitServer('live_occupancy', occupancy);
    expect(service.liveOccupancyForSelectedSite()).toEqual(occupancy);

    selectedSiteId.set('site-2');
    expect(service.liveOccupancyForSelectedSite()).toBeNull();
    selectedSiteId.set('site-1');

    const alert1: AlertEvent = {
      ts: 1100,
      eventId: 'ev-1',
      direction: 'entry',
      personName: 'Alice',
      personId: 'p-1',
      severity: 'high',
      zoneName: 'HIGH Zone',
      zoneId: 'z-1',
      siteName: 'Dubai Mall',
      siteId: 'site-1',
    };
    const alert2: AlertEvent = {
      ...alert1,
      eventId: 'ev-2',
      siteId: 'site-2',
      siteName: 'Tokyo Station',
    };

    fakeSocket.emitServer('alert', alert1);
    fakeSocket.emitServer('alert', alert2);

    expect(service.alerts().map((a) => a.eventId)).toEqual(['ev-2', 'ev-1']);
    expect(service.filteredAlerts().map((a) => a.eventId)).toEqual(['ev-1']);
    expect(service.unreadCount()).toBe(2);

    service.openDrawer();
    expect(service.drawerOpen()).toBe(true);
    expect(service.unreadCount()).toBe(0);

    service.clearAlerts();
    expect(service.alerts()).toEqual([]);

    token.set(null);
    isAuthenticated.set(false);
    TestBed.tick();

    expect(fakeSocket.disconnect).toHaveBeenCalledTimes(1);
    expect(service.status()).toBe('disconnected');
  });

  it('clears live occupancy when disconnected or when cached event becomes stale', () => {
    vi.useFakeTimers();
    token.set('jwt-abc');
    isAuthenticated.set(true);

    const service = TestBed.inject(SocketService);
    TestBed.tick();
    fakeSocket.emitServer('connect');

    const occupancy: LiveOccupancyEvent = {
      ts: Date.now(),
      siteId: 'site-1',
      siteOccupancy: 142,
      zoneId: 'z-1',
      zoneOccupancy: 48,
    };
    fakeSocket.emitServer('live_occupancy', occupancy);
    expect(service.liveOccupancyForSelectedSite()).toEqual(occupancy);

    fakeSocket.emitServer('disconnect');
    expect(service.liveOccupancyForSelectedSite()).toBeNull();

    fakeSocket.emitServer('connect');
    fakeSocket.emitServer('live_occupancy', occupancy);
    expect(service.liveOccupancyForSelectedSite()).toEqual(occupancy);

    vi.advanceTimersByTime(75_000);
    expect(service.liveOccupancyForSelectedSite()).toBeNull();
    vi.useRealTimers();
  });
});

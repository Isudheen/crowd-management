import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AlertEvent } from '../../../core/models/api.models';
import { SocketService } from '../../../core/realtime/socket.service';
import { AlertsDrawer } from './alerts-drawer';

const ALERT_1: AlertEvent = {
  ts: Date.UTC(2026, 11, 16, 10, 0, 0),
  eventId: 'e-1',
  direction: 'entry',
  personName: 'Alice Smith',
  personId: 'p-1',
  severity: 'high',
  zoneName: 'HIGH Zone',
  zoneId: 'z-1',
  siteName: 'Dubai Mall',
  siteId: 'site-1',
};

const ALERT_2: AlertEvent = {
  ...ALERT_1,
  eventId: 'e-2',
  direction: 'exit',
  personName: 'Bob Jones',
  severity: 'low',
  siteName: 'Tokyo Station',
  siteId: 'site-2',
};

describe('AlertsDrawer', () => {
  let drawerOpen: ReturnType<typeof signal<boolean>>;
  let closeDrawer: ReturnType<typeof vi.fn>;
  let clearAlerts: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    drawerOpen = signal(true);
    closeDrawer = vi.fn();
    clearAlerts = vi.fn();

    await TestBed.configureTestingModule({
      imports: [AlertsDrawer],
      providers: [
        {
          provide: SocketService,
          useValue: {
            drawerOpen: drawerOpen.asReadonly(),
            alerts: signal([ALERT_1, ALERT_2]).asReadonly(),
            filteredAlerts: signal([ALERT_1]).asReadonly(),
            closeDrawer,
            clearAlerts,
          },
        },
      ],
    }).compileComponents();
  });

  it('renders alerts and toggles between all sites and current site', () => {
    const fixture = TestBed.createComponent(AlertsDrawer);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Alice Smith');
    expect(el.textContent).toContain('Bob Jones');

    const currentSiteBtn = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Current site',
    )!;
    currentSiteBtn.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Alice Smith');
    expect(el.textContent).not.toContain('Bob Jones');

    const clearBtn = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Clear',
    )!;
    clearBtn.click();
    expect(clearAlerts).toHaveBeenCalledTimes(1);

    const closeBtn = el.querySelector<HTMLButtonElement>(
      'button[aria-label="Close alerts drawer"]',
    )!;
    closeBtn.click();
    expect(closeDrawer).toHaveBeenCalledTimes(1);
  });

  it('hides drawer content when closed', () => {
    drawerOpen.set(false);
    const fixture = TestBed.createComponent(AlertsDrawer);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('aside')).toBeNull();
  });

  it('closes drawer on Escape key press', () => {
    const fixture = TestBed.createComponent(AlertsDrawer);
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closeDrawer).toHaveBeenCalledTimes(1);
  });
});

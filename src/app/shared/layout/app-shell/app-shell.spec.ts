import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { JwtClaims, Site } from '../../../core/models/api.models';
import { SocketService, SocketStatus } from '../../../core/realtime/socket.service';
import { SiteService } from '../../../core/sites/site.service';
import { DateRangePreset } from '../../../core/utils/time.utils';
import { AppShell } from './app-shell';

const SITES: Site[] = [
  {
    siteId: 'site-1',
    name: 'Dubai Mall',
    city: 'Dubai',
    country: 'UAE',
    timezone: 'Asia/Dubai',
    zones: [],
  },
  {
    siteId: 'site-2',
    name: 'Tokyo Station',
    city: 'Tokyo',
    country: 'Japan',
    timezone: 'Asia/Tokyo',
    zones: [],
  },
];

describe('AppShell', () => {
  let selectSiteSpy: ReturnType<typeof vi.fn>;
  let setDatePresetSpy: ReturnType<typeof vi.fn>;
  let reloadSitesSpy: ReturnType<typeof vi.fn>;
  let toggleDrawerSpy: ReturnType<typeof vi.fn>;
  let logoutSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    selectSiteSpy = vi.fn();
    setDatePresetSpy = vi.fn();
    reloadSitesSpy = vi.fn();
    toggleDrawerSpy = vi.fn();
    logoutSpy = vi.fn();

    const user = signal<JwtClaims | null>({
      sub: '1',
      email: 'test@test.com',
      name: 'Test Account',
      role: 'user',
      iat: 1000,
      exp: 9999999999,
    });
    const sites = signal<Site[]>(SITES);
    const selectedSiteId = signal<string | null>('site-1');
    const selectedSite = signal<Site | null>(SITES[0]);
    const datePreset = signal<DateRangePreset>('today');

    await TestBed.configureTestingModule({
      imports: [AppShell],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { user: user.asReadonly(), logout: logoutSpy },
        },
        {
          provide: SiteService,
          useValue: {
            sites: sites.asReadonly(),
            selectedSiteId: selectedSiteId.asReadonly(),
            selectedSite: selectedSite.asReadonly(),
            isLoading: signal(false).asReadonly(),
            error: signal(undefined).asReadonly(),
            datePreset: datePreset.asReadonly(),
            selectSite: selectSiteSpy,
            setDatePreset: setDatePresetSpy,
            reloadSites: reloadSitesSpy,
          },
        },
        {
          provide: SocketService,
          useValue: {
            status: signal<SocketStatus>('connected').asReadonly(),
            unreadCount: signal(3).asReadonly(),
            drawerOpen: signal(false).asReadonly(),
            alerts: signal([]).asReadonly(),
            filteredAlerts: signal([]).asReadonly(),
            toggleDrawer: toggleDrawerSpy,
            closeDrawer: vi.fn(),
            clearAlerts: vi.fn(),
          },
        },
      ],
    }).compileComponents();
  });

  it('renders navigation links, site options, live status, and unread alert count', () => {
    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const navLinks = Array.from(el.querySelectorAll('nav a')).map((a) => a.textContent?.trim());
    expect(navLinks).toEqual(['Overview', 'Crowd Entries']);

    const siteOptions = Array.from(
      el.querySelectorAll<HTMLOptionElement>('#site-selector option'),
    ).map((o) => o.textContent?.trim());
    expect(siteOptions).toEqual(['Dubai Mall (Dubai)', 'Tokyo Station (Tokyo)']);

    expect(el.textContent).toContain('TA');
    expect(el.querySelector('[title*="Test Account"]')).not.toBeNull();
    expect(el.textContent).toContain('Live');
    expect(el.querySelector('button[aria-label="Alerts"]')?.textContent).toContain('3');
  });

  it('delegates site change, date preset change, alerts toggle, and sign out', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const siteSelect = el.querySelector<HTMLSelectElement>('#site-selector')!;
    siteSelect.value = 'site-2';
    siteSelect.dispatchEvent(new Event('change'));
    expect(selectSiteSpy).toHaveBeenCalledWith('site-2');

    const presetSelect = el.querySelector<HTMLSelectElement>('#date-preset-selector')!;
    presetSelect.value = 'last24h';
    presetSelect.dispatchEvent(new Event('change'));
    expect(setDatePresetSpy).toHaveBeenCalledWith('last24h');

    el.querySelector<HTMLButtonElement>('button[aria-label="Alerts"]')?.click();
    expect(toggleDrawerSpy).toHaveBeenCalledTimes(1);

    const signOutBtn = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Logout',
    );
    signOutBtn?.click();
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  it('opens user profile menu on avatar click and logs out from menuitem', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('[role="menu"]')).toBeNull();

    const avatarBtn = el.querySelector<HTMLButtonElement>('button[aria-label="User menu"]')!;
    avatarBtn.click();
    fixture.detectChanges();

    const menu = el.querySelector('[role="menu"]');
    expect(menu).not.toBeNull();
    expect(menu?.textContent).toContain('Test Account');
    expect(menu?.textContent).toContain('test@test.com');

    const menuLogoutBtn = menu?.querySelector<HTMLButtonElement>('[role="menuitem"]')!;
    menuLogoutBtn.click();
    fixture.detectChanges();

    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
    expect(el.querySelector('[role="menu"]')).toBeNull();
  });

  it('closes user profile menu on Escape key', () => {
    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    el.querySelector<HTMLButtonElement>('button[aria-label="User menu"]')?.click();
    fixture.detectChanges();
    expect(el.querySelector('[role="menu"]')).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(el.querySelector('[role="menu"]')).toBeNull();
  });
});

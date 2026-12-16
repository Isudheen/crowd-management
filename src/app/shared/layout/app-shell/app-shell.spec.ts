import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { JwtClaims, Site } from '../../../core/models/api.models';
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
  let logoutSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    selectSiteSpy = vi.fn();
    setDatePresetSpy = vi.fn();
    reloadSitesSpy = vi.fn();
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
      ],
    }).compileComponents();
  });

  it('renders navigation links, site options, and user info', () => {
    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const navLinks = Array.from(el.querySelectorAll('nav a')).map((a) => a.textContent?.trim());
    expect(navLinks).toEqual(['Overview', 'Crowd Entries']);

    const siteOptions = Array.from(
      el.querySelectorAll<HTMLOptionElement>('#site-selector option'),
    ).map((o) => o.textContent?.trim());
    expect(siteOptions).toEqual(['Dubai Mall (Dubai)', 'Tokyo Station (Tokyo)']);

    expect(el.textContent).toContain('Test Account');
  });

  it('delegates site change, date preset change, and sign out', () => {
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

    const signOutBtn = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Sign out',
    );
    signOutBtn?.click();
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { Site } from '../models/api.models';
import { SiteService } from './site.service';

const MOCK_SITES: Site[] = [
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

describe('SiteService', () => {
  let httpTesting: HttpTestingController;
  let isAuthenticated: ReturnType<typeof signal<boolean>>;

  beforeEach(() => {
    isAuthenticated = signal(false);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: { isAuthenticated: isAuthenticated.asReadonly() },
        },
      ],
    });
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('does not fetch sites while unauthenticated', () => {
    const service = TestBed.inject(SiteService);
    TestBed.tick();

    httpTesting.expectNone(`${environment.apiBaseUrl}/api/sites`);
    expect(service.sites()).toEqual([]);
    expect(service.selectedSiteId()).toBeNull();
  });

  it('fetches sites upon authentication and auto-selects the first site', async () => {
    isAuthenticated.set(true);
    const service = TestBed.inject(SiteService);
    TestBed.tick();

    const req = httpTesting.expectOne(`${environment.apiBaseUrl}/api/sites`);
    expect(req.request.method).toBe('GET');
    req.flush(MOCK_SITES);
    await Promise.resolve();
    TestBed.tick();

    expect(service.sites()).toEqual(MOCK_SITES);
    expect(service.selectedSiteId()).toBe('site-1');
    expect(service.selectedSite()?.name).toBe('Dubai Mall');

    service.selectSite('site-2');
    expect(service.selectedSite()?.timezone).toBe('Asia/Tokyo');

    service.setDatePreset('last7d');
    expect(service.datePreset()).toBe('last7d');
    const { current } = service.timeWindows();
    expect(current.toUtc - current.fromUtc).toBe(7 * 86_400_000);
  });

  it('clears sites and selectedSiteId when user logs out', async () => {
    isAuthenticated.set(true);
    const service = TestBed.inject(SiteService);
    TestBed.tick();

    httpTesting.expectOne(`${environment.apiBaseUrl}/api/sites`).flush(MOCK_SITES);
    await Promise.resolve();
    TestBed.tick();
    expect(service.selectedSiteId()).toBe('site-1');

    isAuthenticated.set(false);
    TestBed.tick();

    expect(service.sites()).toEqual([]);
    expect(service.selectedSiteId()).toBeNull();
  });
});

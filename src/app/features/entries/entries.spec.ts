import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { EntryExitResponse, Site } from '../../core/models/api.models';
import { SiteService } from '../../core/sites/site.service';
import { Entries } from './entries';

const SITE_1: Site = {
  siteId: 'site-1',
  name: 'Dubai Mall',
  city: 'Dubai',
  country: 'UAE',
  timezone: 'Asia/Dubai',
  zones: [],
};

const SITE_2: Site = {
  siteId: 'site-2',
  name: 'Tokyo Station',
  city: 'Tokyo',
  country: 'Japan',
  timezone: 'Asia/Tokyo',
  zones: [],
};

const PAGE_1_RESPONSE: EntryExitResponse = {
  siteId: 'site-1',
  fromUtc: 1000,
  toUtc: 2000,
  pageSize: 10,
  pageNumber: 1,
  totalRecords: 25,
  totalPages: 3,
  records: [
    {
      personId: 'p-1',
      personName: 'John Prohaska',
      gender: 'female',
      zoneId: 'z-1',
      zoneName: 'Dubai Mall MEDIUM Zone',
      severity: 'medium',
      entryUtc: 1500,
      entryLocal: '16/12/2026 11:30:34',
      exitUtc: null,
      exitLocal: null,
      dwellMinutes: null,
    },
    {
      personId: 'p-2',
      personName: 'Lewis Hahn',
      gender: 'male',
      zoneId: 'z-2',
      zoneName: 'Dubai Mall HIGH Zone',
      severity: 'high',
      entryUtc: 1200,
      entryLocal: '16/12/2026 10:15:00',
      exitUtc: 1800,
      exitLocal: '16/12/2026 10:37:30',
      dwellMinutes: 22.5,
    },
  ],
};

describe('Entries', () => {
  let httpTesting: HttpTestingController;
  let selectedSiteId: ReturnType<typeof signal<string | null>>;
  let selectedSite: ReturnType<typeof signal<Site | null>>;
  let timeWindows: ReturnType<
    typeof signal<{
      current: { fromUtc: number; toUtc: number };
      previous: { fromUtc: number; toUtc: number };
    }>
  >;
  let refreshTimeWindowSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    selectedSiteId = signal<string | null>('site-1');
    selectedSite = signal<Site | null>(SITE_1);
    timeWindows = signal({
      current: { fromUtc: 1000, toUtc: 2000 },
      previous: { fromUtc: 0, toUtc: 1000 },
    });
    refreshTimeWindowSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [Entries],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: SiteService,
          useValue: {
            selectedSiteId: selectedSiteId.asReadonly(),
            selectedSite: selectedSite.asReadonly(),
            timeWindows: timeWindows.asReadonly(),
            refreshTimeWindow: refreshTimeWindowSpy,
          },
        },
      ],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('does not request entries when no site is selected', () => {
    selectedSiteId.set(null);
    selectedSite.set(null);
    const fixture = TestBed.createComponent(Entries);
    fixture.detectChanges();

    httpTesting.expectNone(`${environment.apiBaseUrl}/api/analytics/entry-exit`);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Select or wait for a site',
    );
  });

  it('renders visitor records including Still Inside and formatted dwell time', async () => {
    const fixture = TestBed.createComponent(Entries);
    fixture.detectChanges();

    const req = httpTesting.expectOne(`${environment.apiBaseUrl}/api/analytics/entry-exit`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      siteId: 'site-1',
      fromUtc: 1000,
      toUtc: 2000,
      pageSize: 10,
      pageNumber: 1,
    });
    req.flush(PAGE_1_RESPONSE);

    await Promise.resolve();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('John Prohaska');
    expect(el.textContent).toContain('female');
    expect(el.textContent).toContain('--');
    expect(el.textContent).toContain('Lewis Hahn');
    expect(el.textContent).toContain('22m 30s');
    expect(el.textContent).toContain('Showing 1–10 of 25');
  });

  it('requests next page and resets pageNumber to 1 when site changes', async () => {
    const fixture = TestBed.createComponent(Entries);
    fixture.detectChanges();

    httpTesting
      .expectOne(`${environment.apiBaseUrl}/api/analytics/entry-exit`)
      .flush(PAGE_1_RESPONSE);
    await Promise.resolve();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const nextBtn = el.querySelector<HTMLButtonElement>('button[aria-label="Next page"]')!;
    nextBtn.click();
    fixture.detectChanges();

    const page2Req = httpTesting.expectOne(`${environment.apiBaseUrl}/api/analytics/entry-exit`);
    expect(page2Req.request.body.pageNumber).toBe(2);
    page2Req.flush({ ...PAGE_1_RESPONSE, pageNumber: 2 });
    await Promise.resolve();
    fixture.detectChanges();

    selectedSiteId.set('site-2');
    selectedSite.set(SITE_2);
    fixture.detectChanges();

    const resetReq = httpTesting.expectOne(`${environment.apiBaseUrl}/api/analytics/entry-exit`);
    expect(resetReq.request.body.siteId).toBe('site-2');
    expect(resetReq.request.body.pageNumber).toBe(1);
    resetReq.flush({ ...PAGE_1_RESPONSE, siteId: 'site-2', pageNumber: 1 });
  });

  it('renders error banner and retries on click', async () => {
    const fixture = TestBed.createComponent(Entries);
    fixture.detectChanges();

    httpTesting
      .expectOne(`${environment.apiBaseUrl}/api/analytics/entry-exit`)
      .flush('Server error', { status: 500, statusText: 'Server Error' });
    await Promise.resolve();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Unable to load crowd entry records.');

    const retryBtn = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Retry',
    )!;
    retryBtn.click();
    fixture.detectChanges();

    const retryReq = httpTesting.expectOne(`${environment.apiBaseUrl}/api/analytics/entry-exit`);
    retryReq.flush(PAGE_1_RESPONSE);
  });

  it('refreshes via time window without issuing a duplicate reload request', async () => {
    const fixture = TestBed.createComponent(Entries);
    fixture.detectChanges();

    httpTesting
      .expectOne(`${environment.apiBaseUrl}/api/analytics/entry-exit`)
      .flush(PAGE_1_RESPONSE);
    await Promise.resolve();
    fixture.detectChanges();

    const refreshBtn = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.trim() === 'Refresh')!;
    refreshBtn.click();
    fixture.detectChanges();

    expect(refreshTimeWindowSpy).toHaveBeenCalledTimes(1);
    httpTesting.expectNone(`${environment.apiBaseUrl}/api/analytics/entry-exit`);
  });
});

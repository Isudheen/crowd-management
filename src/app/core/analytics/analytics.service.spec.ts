import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { SiteService } from '../sites/site.service';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  let httpTesting: HttpTestingController;
  let selectedSiteId: ReturnType<typeof signal<string | null>>;
  let timeWindows: ReturnType<
    typeof signal<{
      current: { fromUtc: number; toUtc: number };
      previous: { fromUtc: number; toUtc: number };
    }>
  >;

  beforeEach(() => {
    selectedSiteId = signal<string | null>(null);
    timeWindows = signal({
      current: { fromUtc: 2000, toUtc: 3000 },
      previous: { fromUtc: 1000, toUtc: 2000 },
    });

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: SiteService,
          useValue: {
            selectedSiteId: selectedSiteId.asReadonly(),
            timeWindows: timeWindows.asReadonly(),
          },
        },
      ],
    });
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('does not issue analytics requests when no site is selected', () => {
    const service = TestBed.inject(AnalyticsService);
    TestBed.tick();

    httpTesting.expectNone(() => true);
    expect(service.estimatedLiveOccupancy()).toBeNull();
  });

  it('fetches analytics and computes deltas and demographics totals', async () => {
    selectedSiteId.set('site-1');
    const service = TestBed.inject(AnalyticsService);
    TestBed.tick();

    const footfallReqs = httpTesting.match(`${environment.apiBaseUrl}/api/analytics/footfall`);
    expect(footfallReqs).toHaveLength(2);
    footfallReqs[0].flush({ siteId: 'site-1', fromUtc: 2000, toUtc: 3000, footfall: 120 });
    footfallReqs[1].flush({ siteId: 'site-1', fromUtc: 1000, toUtc: 2000, footfall: 100 });

    const dwellReqs = httpTesting.match(`${environment.apiBaseUrl}/api/analytics/dwell`);
    expect(dwellReqs).toHaveLength(2);
    dwellReqs[0].flush({
      siteId: 'site-1',
      fromUtc: 2000,
      toUtc: 3000,
      avgDwellMinutes: 18,
      dwellRecords: 40,
    });
    dwellReqs[1].flush({
      siteId: 'site-1',
      fromUtc: 1000,
      toUtc: 2000,
      avgDwellMinutes: 20,
      dwellRecords: 35,
    });

    const occupancyReq = httpTesting.expectOne(
      `${environment.apiBaseUrl}/api/analytics/occupancy`,
    );
    occupancyReq.flush({
      siteId: 'site-1',
      fromUtc: 2000,
      toUtc: 3000,
      timezone: 'Asia/Dubai',
      buckets: [
        { utc: 2000, local: '16/12/2026 10:00:00', avg: 100 },
        { utc: 2500, local: '16/12/2026 11:00:00', avg: 125.4 },
      ],
    });

    const demographicsReq = httpTesting.expectOne(
      `${environment.apiBaseUrl}/api/analytics/demographics`,
    );
    demographicsReq.flush({
      siteId: 'site-1',
      fromUtc: 2000,
      toUtc: 3000,
      timezone: 'Asia/Dubai',
      buckets: [
        { utc: 2000, local: '16/12/2026 10:00:00', male: 60, female: 40 },
        { utc: 2500, local: '16/12/2026 11:00:00', male: 90, female: 60 },
      ],
    });

    await Promise.resolve();
    TestBed.tick();

    expect(service.footfallDelta()).toBe(20);
    expect(service.dwellDelta()).toBe(-10);
    expect(service.estimatedLiveOccupancy()).toBe(125);
    expect(service.occupancyDelta()).toBe(25.4);
    expect(service.demographicsTotals()).toEqual({
      male: 150,
      female: 100,
      malePercent: 60,
      femalePercent: 40,
    });
  });
});

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AnalyticsService } from '../../core/analytics/analytics.service';
import { Site } from '../../core/models/api.models';
import { SiteService } from '../../core/sites/site.service';
import { DateRangePreset } from '../../core/utils/time.utils';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders KPI metrics and refreshes data when requested', () => {
    const refreshTimeWindow = vi.fn();
    const reloadAll = vi.fn();

    const selectedSite = signal<Site | null>({
      siteId: 'site-1',
      name: 'Dubai Mall',
      city: 'Dubai',
      country: 'UAE',
      timezone: 'Asia/Dubai',
      zones: [],
    });

    TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        {
          provide: SiteService,
          useValue: {
            selectedSite: selectedSite.asReadonly(),
            datePreset: signal<DateRangePreset>('today').asReadonly(),
            refreshTimeWindow,
          },
        },
        {
          provide: AnalyticsService,
          useValue: {
            estimatedLiveOccupancy: signal(118).asReadonly(),
            occupancyDelta: signal(4.2).asReadonly(),
            footfallDelta: signal(12.5).asReadonly(),
            dwellDelta: signal(-3.1).asReadonly(),
            occupancyBuckets: signal([
              { utc: 1000, local: '16/12/2026 10:00:00', avg: 118 },
            ]).asReadonly(),
            demographicsBuckets: signal([
              { utc: 1000, local: '16/12/2026 10:00:00', male: 64, female: 54 },
            ]).asReadonly(),
            demographicsTotals: signal({
              male: 64,
              female: 54,
              malePercent: 54.2,
              femalePercent: 45.8,
            }).asReadonly(),
            footfallResource: {
              value: signal({ siteId: 'site-1', fromUtc: 0, toUtc: 1, footfall: 4520 }).asReadonly(),
              isLoading: signal(false).asReadonly(),
              error: signal(undefined).asReadonly(),
              reload: vi.fn(),
            },
            dwellResource: {
              value: signal({
                siteId: 'site-1',
                fromUtc: 0,
                toUtc: 1,
                avgDwellMinutes: 22.5,
                dwellRecords: 4500,
              }).asReadonly(),
              isLoading: signal(false).asReadonly(),
              error: signal(undefined).asReadonly(),
              reload: vi.fn(),
            },
            occupancyResource: {
              isLoading: signal(false).asReadonly(),
              error: signal(undefined).asReadonly(),
              reload: vi.fn(),
            },
            demographicsResource: {
              isLoading: signal(false).asReadonly(),
              error: signal(undefined).asReadonly(),
              reload: vi.fn(),
            },
            reloadAll,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Dubai Mall');
    expect(el.textContent).toContain('118');
    expect(el.textContent).toContain('4,520');
    expect(el.textContent).toContain('22m 30s');
    expect(el.textContent).toContain('+12.5%');
    expect(el.textContent).toContain('54.2%');

    const refreshBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Refresh data'),
    );
    refreshBtn?.click();
    expect(refreshTimeWindow).toHaveBeenCalledTimes(1);
    expect(reloadAll).toHaveBeenCalledTimes(1);
  });
});

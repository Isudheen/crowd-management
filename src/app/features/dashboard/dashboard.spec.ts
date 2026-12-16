import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Site } from '../../core/models/api.models';
import { SiteService } from '../../core/sites/site.service';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  it('displays the selected site and active time preset', () => {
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
            datePreset: signal('today').asReadonly(),
            timeWindows: signal({
              current: { fromUtc: 1000, toUtc: 2000 },
              previous: { fromUtc: 0, toUtc: 1000 },
            }).asReadonly(),
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Dubai Mall');
    expect(el.textContent).toContain('Asia/Dubai');
    expect(el.textContent).toContain('today');
  });
});

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Site } from '../../core/models/api.models';
import { SiteService } from '../../core/sites/site.service';
import { Entries } from './entries';

describe('Entries', () => {
  it('displays the selected site name', () => {
    const selectedSite = signal<Site | null>({
      siteId: 'site-1',
      name: 'Dubai Mall',
      city: 'Dubai',
      country: 'UAE',
      timezone: 'Asia/Dubai',
      zones: [],
    });

    TestBed.configureTestingModule({
      imports: [Entries],
      providers: [
        {
          provide: SiteService,
          useValue: { selectedSite: selectedSite.asReadonly() },
        },
      ],
    });

    const fixture = TestBed.createComponent(Entries);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Dubai Mall');
  });
});

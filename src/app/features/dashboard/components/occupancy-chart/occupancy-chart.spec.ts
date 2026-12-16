import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { OccupancyBucket } from '../../../../core/models/api.models';
import { OccupancyChart } from './occupancy-chart';

@Component({
  imports: [OccupancyChart],
  template: `
    <app-occupancy-chart
      [buckets]="buckets()"
      [loading]="loading()"
      [hasError]="hasError()"
      (retry)="retried = retried + 1"
    />
  `,
})
class TestHost {
  readonly buckets = signal<OccupancyBucket[]>([]);
  readonly loading = signal(false);
  readonly hasError = signal(false);
  retried = 0;
}

describe('OccupancyChart', () => {
  beforeEach(async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await TestBed.configureTestingModule({
      imports: [TestHost],
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows empty state when buckets are empty', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No occupancy buckets available',
    );
  });

  it('renders canvas when buckets exist and emits retry on error', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.componentInstance.buckets.set([
      { utc: 1000, local: '16/12/2026 10:00:00', avg: 112.4 },
    ]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('canvas')).not.toBeNull();

    fixture.componentInstance.hasError.set(true);
    fixture.detectChanges();
    const retryBtn = (fixture.nativeElement as HTMLElement).querySelector('button');
    retryBtn?.click();
    expect(fixture.componentInstance.retried).toBe(1);
  });
});

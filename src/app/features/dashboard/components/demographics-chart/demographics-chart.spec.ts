import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { DemographicsBucket } from '../../../../core/models/api.models';
import { DemographicsChart } from './demographics-chart';

@Component({
  imports: [DemographicsChart],
  template: `
    <app-demographics-chart
      [buckets]="buckets()"
      [maleTotal]="maleTotal()"
      [femaleTotal]="femaleTotal()"
      [malePercent]="malePercent()"
      [femalePercent]="femalePercent()"
      [loading]="loading()"
      [hasError]="hasError()"
      (retry)="retried = retried + 1"
    />
  `,
})
class TestHost {
  readonly buckets = signal<DemographicsBucket[]>([]);
  readonly maleTotal = signal(0);
  readonly femaleTotal = signal(0);
  readonly malePercent = signal(0);
  readonly femalePercent = signal(0);
  readonly loading = signal(false);
  readonly hasError = signal(false);
  retried = 0;
}

describe('DemographicsChart', () => {
  beforeEach(async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await TestBed.configureTestingModule({
      imports: [TestHost],
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders gender percentages when data is provided', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.componentInstance.buckets.set([
      { utc: 1000, local: '16/12/2026 10:00:00', male: 60, female: 40 },
    ]);
    fixture.componentInstance.maleTotal.set(60);
    fixture.componentInstance.femaleTotal.set(40);
    fixture.componentInstance.malePercent.set(60);
    fixture.componentInstance.femalePercent.set(40);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('60%');
    expect(el.textContent).toContain('40%');
    expect(el.querySelectorAll('canvas').length).toBe(2);
  });

  it('emits retry when error state button is clicked', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.componentInstance.hasError.set(true);
    fixture.detectChanges();

    const retryBtn = (fixture.nativeElement as HTMLElement).querySelector('button');
    retryBtn?.click();
    expect(fixture.componentInstance.retried).toBe(1);
  });
});

import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KpiCard } from './kpi-card';

@Component({
  imports: [KpiCard],
  template: `
    <app-kpi-card
      [label]="label"
      [value]="value"
      [deltaPercent]="deltaPercent"
      [deltaLabel]="deltaLabel"
      [loading]="loading"
      [liveBadge]="liveBadge"
    />
  `,
})
class TestHost {
  label = "Today's Footfall";
  value = '1,234';
  deltaPercent: number | null = 12.5;
  deltaLabel = 'vs yesterday';
  loading = false;
  liveBadge = false;
}

describe('KpiCard', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHost],
    }).compileComponents();
  });

  it('renders label, value, positive delta, and live badge', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.componentInstance.liveBadge = true;
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain("Today's Footfall");
    expect(el.textContent).toContain('1,234');
    expect(el.textContent).toContain('+12.5%');
    expect(el.textContent).toContain('vs yesterday');
    expect(el.textContent).toContain('Latest');
  });

  it('renders loading skeleton instead of value when loading', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.componentInstance.loading = true;
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).not.toContain('1,234');
    expect(el.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);
  });
});

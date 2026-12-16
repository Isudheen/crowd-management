import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-kpi-card',
  templateUrl: './kpi-card.html',
  styleUrl: './kpi-card.css',
})
export class KpiCard {
  readonly label = input.required<string>();
  readonly value = input<string>('—');
  readonly deltaPercent = input<number | null>(null);
  readonly comparisonPeriod = input<string>('yesterday');
  readonly deltaLabel = input<string>('');
  readonly subtitle = input<string>('');
  readonly loading = input<boolean>(false);
  readonly liveBadge = input<boolean>(false);
  readonly liveLabel = input<string>('Latest');
  readonly embedded = input<boolean>(false);

  protected readonly deltaTone = computed<'up' | 'down' | 'neutral'>(() => {
    const delta = this.deltaPercent();
    if (delta === null || delta === 0) {
      return 'neutral';
    }
    return delta > 0 ? 'up' : 'down';
  });

  protected readonly formattedComparison = computed(() => {
    const delta = this.deltaPercent();
    if (delta === null) {
      return null;
    }
    const abs = Math.abs(delta);
    const direction = delta >= 0 ? 'More' : 'Less';
    const base = `${abs}% ${direction} than ${this.comparisonPeriod()}`;
    return this.deltaLabel() ? `${base} · ${this.deltaLabel()}` : base;
  });
}

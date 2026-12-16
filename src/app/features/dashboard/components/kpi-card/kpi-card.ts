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
  readonly deltaLabel = input<string>('vs previous period');
  readonly subtitle = input<string>('');
  readonly loading = input<boolean>(false);
  readonly liveBadge = input<boolean>(false);
  readonly liveLabel = input<string>('Latest');

  protected readonly formattedDelta = computed(() => {
    const delta = this.deltaPercent();
    if (delta === null) {
      return null;
    }
    const sign = delta > 0 ? '+' : '';
    return `${sign}${delta}%`;
  });

  protected readonly deltaTone = computed<'up' | 'down' | 'neutral'>(() => {
    const delta = this.deltaPercent();
    if (delta === null || delta === 0) {
      return 'neutral';
    }
    return delta > 0 ? 'up' : 'down';
  });
}

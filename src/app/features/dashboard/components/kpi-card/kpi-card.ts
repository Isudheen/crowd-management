import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-kpi-card',
  templateUrl: './kpi-card.html',
  styleUrl: './kpi-card.css',
})
export class KpiCard {
  /** Metric title displayed above the KPI value. */
  readonly label = input.required<string>();

  /** Formatted primary metric value. */
  readonly value = input<string>('—');

  /** Percentage change relative to the baseline period. */
  readonly deltaPercent = input<number | null>(null);

  /** Baseline period name used in the comparison label. */
  readonly comparisonPeriod = input<string>('yesterday');

  /** Optional extra context appended to the comparison line. */
  readonly deltaLabel = input<string>('');

  /** Fallback secondary text shown when deltaPercent is null. */
  readonly subtitle = input<string>('');

  /** Displays a loading skeleton instead of metric values. */
  readonly loading = input<boolean>(false);

  /** Displays the status pill in the card header. */
  readonly liveBadge = input<boolean>(false);

  /** Text rendered inside the live status pill. */
  readonly liveLabel = input<string>('Latest');

  /** Omits outer card chrome when rendered inside a grouped KPI container. */
  readonly embedded = input<boolean>(false);

  /** Trend direction used to pick the indicator icon and color. */
  protected readonly deltaTone = computed<'up' | 'down' | 'neutral'>(() => {
    const delta = this.deltaPercent();
    if (delta === null || delta === 0) {
      return 'neutral';
    }
    return delta > 0 ? 'up' : 'down';
  });

  /** Human-readable comparison string derived from deltaPercent. */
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

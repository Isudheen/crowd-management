import { Component, computed, inject } from '@angular/core';
import { AnalyticsService } from '../../core/analytics/analytics.service';
import { SocketService } from '../../core/realtime/socket.service';
import { SiteService } from '../../core/sites/site.service';
import { formatDwellMinutes } from '../../core/utils/format.utils';
import { DemographicsChart } from './components/demographics-chart/demographics-chart';
import { KpiCard } from './components/kpi-card/kpi-card';
import { OccupancyChart } from './components/occupancy-chart/occupancy-chart';

const NUMBER_FORMAT = new Intl.NumberFormat('en-US');

@Component({
  selector: 'app-dashboard',
  imports: [KpiCard, OccupancyChart, DemographicsChart],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private readonly siteService = inject(SiteService);
  private readonly socketService = inject(SocketService);

  /** Analytics resources and computed aggregations for the active site. */
  protected readonly analytics = inject(AnalyticsService);

  /** Currently active site record. */
  protected readonly selectedSite = this.siteService.selectedSite;

  /** Selected date preset controlling chart labels and KPI copy. */
  protected readonly datePreset = this.siteService.datePreset;

  /** Whether live Socket.IO occupancy updates are active for the selected site. */
  protected readonly isLiveStreaming = computed(
    () =>
      this.socketService.status() === 'connected' &&
      this.socketService.liveOccupancyForSelectedSite() !== null,
  );

  /** Formatted live gender count suffix when provided by Socket.IO. */
  protected readonly liveGenderLabel = computed(() => {
    const live = this.socketService.liveOccupancyForSelectedSite();
    return live?.genderCount ? `${live.genderCount.male}M / ${live.genderCount.female}F` : '';
  });

  /** Includes calendar dates on chart axis labels for multi-day presets. */
  protected readonly includeDateInLabels = computed(() => this.datePreset() !== 'today');

  /** Baseline period label used in KPI comparison strings. */
  protected readonly comparisonPeriod = computed(() => {
    const preset = this.datePreset();
    if (preset === 'last24h') {
      return 'prior 24h';
    }
    if (preset === 'last7d') {
      return 'prior 7d';
    }
    return 'yesterday';
  });

  /** Contextual footfall KPI title matching the active preset. */
  protected readonly footfallLabel = computed(() => {
    const preset = this.datePreset();
    if (preset === 'last24h') {
      return '24h Footfall';
    }
    if (preset === 'last7d') {
      return '7-Day Footfall';
    }
    return "Today's Footfall";
  });

  /** Formatted live occupancy value, preferring real-time socket counts over historical buckets. */
  protected readonly liveOccupancyDisplay = computed(() => {
    const live = this.socketService.liveOccupancyForSelectedSite()?.siteOccupancy;
    const value = live ?? this.analytics.estimatedLiveOccupancy();
    return value === null ? '—' : NUMBER_FORMAT.format(value);
  });

  /** Formatted footfall count for the active window. */
  protected readonly footfallDisplay = computed(() => {
    const value = this.analytics.footfallResource.hasValue()
      ? this.analytics.footfallResource.value().footfall
      : undefined;
    return value === undefined ? '—' : NUMBER_FORMAT.format(value);
  });

  /** Formatted average dwell duration for the active window. */
  protected readonly dwellDisplay = computed(() =>
    formatDwellMinutes(
      this.analytics.dwellResource.hasValue()
        ? this.analytics.dwellResource.value().avgDwellMinutes
        : undefined,
    ),
  );

  /** Fallback subtitle displaying sample size when dwell comparison is unavailable. */
  protected readonly dwellSubtitle = computed(() => {
    const records = this.analytics.dwellResource.hasValue()
      ? this.analytics.dwellResource.value().dwellRecords
      : undefined;
    return records !== undefined ? `${NUMBER_FORMAT.format(records)} dwell records` : '';
  });

  /** Advances the time window and reloads all dashboard metrics. */
  protected refreshAll(): void {
    this.siteService.refreshTimeWindow();
    this.analytics.reloadAll();
  }
}

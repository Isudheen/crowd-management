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
  protected readonly analytics = inject(AnalyticsService);

  protected readonly selectedSite = this.siteService.selectedSite;
  protected readonly datePreset = this.siteService.datePreset;
  protected readonly isLiveStreaming = computed(
    () =>
      this.socketService.status() === 'connected' &&
      this.socketService.liveOccupancyForSelectedSite() !== null,
  );
  protected readonly liveGenderLabel = computed(() => {
    const live = this.socketService.liveOccupancyForSelectedSite();
    return live?.genderCount ? `${live.genderCount.male}M / ${live.genderCount.female}F` : '';
  });

  protected readonly includeDateInLabels = computed(() => this.datePreset() !== 'today');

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

  protected readonly liveOccupancyDisplay = computed(() => {
    const live = this.socketService.liveOccupancyForSelectedSite()?.siteOccupancy;
    const value = live ?? this.analytics.estimatedLiveOccupancy();
    return value === null ? '—' : NUMBER_FORMAT.format(value);
  });

  protected readonly footfallDisplay = computed(() => {
    const value = this.analytics.footfallResource.hasValue()
      ? this.analytics.footfallResource.value().footfall
      : undefined;
    return value === undefined ? '—' : NUMBER_FORMAT.format(value);
  });

  protected readonly dwellDisplay = computed(() =>
    formatDwellMinutes(
      this.analytics.dwellResource.hasValue()
        ? this.analytics.dwellResource.value().avgDwellMinutes
        : undefined,
    ),
  );

  protected readonly dwellSubtitle = computed(() => {
    const records = this.analytics.dwellResource.hasValue()
      ? this.analytics.dwellResource.value().dwellRecords
      : undefined;
    return records !== undefined ? `${NUMBER_FORMAT.format(records)} dwell records` : '';
  });

  protected refreshAll(): void {
    this.siteService.refreshTimeWindow();
    this.analytics.reloadAll();
  }
}

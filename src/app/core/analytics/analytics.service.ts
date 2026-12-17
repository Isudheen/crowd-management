import { httpResource } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  AnalyticsRangeRequest,
  DemographicsResponse,
  DwellResponse,
  FootfallResponse,
  OccupancyResponse,
} from '../models/api.models';
import { SiteService } from '../sites/site.service';
import { computePercentDelta } from '../utils/format.utils';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly siteService = inject(SiteService);

  private readonly currentRequest = computed<AnalyticsRangeRequest | undefined>(() => {
    const siteId = this.siteService.selectedSiteId();
    if (!siteId) {
      return undefined;
    }
    const { current } = this.siteService.timeWindows();
    return { siteId, fromUtc: current.fromUtc, toUtc: current.toUtc };
  });

  private readonly previousRequest = computed<AnalyticsRangeRequest | undefined>(() => {
    const siteId = this.siteService.selectedSiteId();
    if (!siteId) {
      return undefined;
    }
    const { previous } = this.siteService.timeWindows();
    return { siteId, fromUtc: previous.fromUtc, toUtc: previous.toUtc };
  });

  /** Footfall count for the active time window. */
  readonly footfallResource = httpResource<FootfallResponse>(() => {
    const body = this.currentRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/footfall`, method: 'POST', body }
      : undefined;
  });

  /** Footfall count for the comparison window. */
  readonly previousFootfallResource = httpResource<FootfallResponse>(() => {
    const body = this.previousRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/footfall`, method: 'POST', body }
      : undefined;
  });

  /** Average dwell duration for the active time window. */
  readonly dwellResource = httpResource<DwellResponse>(() => {
    const body = this.currentRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/dwell`, method: 'POST', body }
      : undefined;
  });

  /** Average dwell duration for the comparison window. */
  readonly previousDwellResource = httpResource<DwellResponse>(() => {
    const body = this.previousRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/dwell`, method: 'POST', body }
      : undefined;
  });

  /** Hourly occupancy averages for the active window. */
  readonly occupancyResource = httpResource<OccupancyResponse>(() => {
    const body = this.currentRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/occupancy`, method: 'POST', body }
      : undefined;
  });

  /** Hourly male/female demographics breakdown for the active window. */
  readonly demographicsResource = httpResource<DemographicsResponse>(() => {
    const body = this.currentRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/demographics`, method: 'POST', body }
      : undefined;
  });

  /** Percentage change in footfall compared to the previous window. */
  readonly footfallDelta = computed(() =>
    computePercentDelta(
      this.footfallResource.hasValue() ? this.footfallResource.value().footfall : undefined,
      this.previousFootfallResource.hasValue()
        ? this.previousFootfallResource.value().footfall
        : undefined,
    ),
  );

  /** Percentage change in average dwell time compared to the previous window. */
  readonly dwellDelta = computed(() =>
    computePercentDelta(
      this.dwellResource.hasValue() ? this.dwellResource.value().avgDwellMinutes : undefined,
      this.previousDwellResource.hasValue()
        ? this.previousDwellResource.value().avgDwellMinutes
        : undefined,
    ),
  );

  /** Occupancy time-series buckets for the active site and range. */
  readonly occupancyBuckets = computed(() =>
    this.occupancyResource.hasValue() ? this.occupancyResource.value().buckets : [],
  );

  /** Fallback occupancy count derived from the latest hourly bucket. */
  readonly estimatedLiveOccupancy = computed<number | null>(() => {
    const buckets = this.occupancyBuckets();
    if (buckets.length === 0) {
      return null;
    }
    return Math.round(buckets[buckets.length - 1].avg);
  });

  /** Hour-over-hour occupancy percentage change between the last two buckets. */
  readonly occupancyDelta = computed(() => {
    const buckets = this.occupancyBuckets();
    if (buckets.length < 2) {
      return null;
    }
    return computePercentDelta(buckets[buckets.length - 1].avg, buckets[buckets.length - 2].avg);
  });

  /** Demographics time-series buckets for the active site and range. */
  readonly demographicsBuckets = computed(() =>
    this.demographicsResource.hasValue() ? this.demographicsResource.value().buckets : [],
  );

  /** Average hourly male/female presence and percentage shares across the active window. */
  readonly demographicsTotals = computed(() => {
    const buckets = this.demographicsBuckets();
    if (buckets.length === 0) {
      return { male: 0, female: 0, malePercent: 0, femalePercent: 0 };
    }
    let maleSum = 0;
    let femaleSum = 0;
    for (const bucket of buckets) {
      maleSum += bucket.male;
      femaleSum += bucket.female;
    }
    const total = maleSum + femaleSum;
    return {
      male: Math.round((maleSum / buckets.length) * 10) / 10,
      female: Math.round((femaleSum / buckets.length) * 10) / 10,
      malePercent: total > 0 ? Math.round((maleSum / total) * 1000) / 10 : 0,
      femalePercent: total > 0 ? Math.round((femaleSum / total) * 1000) / 10 : 0,
    };
  });

  /** Refreshes all dashboard analytics resources. */
  reloadAll(): void {
    this.footfallResource.reload();
    this.previousFootfallResource.reload();
    this.dwellResource.reload();
    this.previousDwellResource.reload();
    this.occupancyResource.reload();
    this.demographicsResource.reload();
  }
}

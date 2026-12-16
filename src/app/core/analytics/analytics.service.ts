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

  readonly footfallResource = httpResource<FootfallResponse>(() => {
    const body = this.currentRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/footfall`, method: 'POST', body }
      : undefined;
  });

  readonly previousFootfallResource = httpResource<FootfallResponse>(() => {
    const body = this.previousRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/footfall`, method: 'POST', body }
      : undefined;
  });

  readonly dwellResource = httpResource<DwellResponse>(() => {
    const body = this.currentRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/dwell`, method: 'POST', body }
      : undefined;
  });

  readonly previousDwellResource = httpResource<DwellResponse>(() => {
    const body = this.previousRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/dwell`, method: 'POST', body }
      : undefined;
  });

  readonly occupancyResource = httpResource<OccupancyResponse>(() => {
    const body = this.currentRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/occupancy`, method: 'POST', body }
      : undefined;
  });

  readonly demographicsResource = httpResource<DemographicsResponse>(() => {
    const body = this.currentRequest();
    return body
      ? { url: `${environment.apiBaseUrl}/api/analytics/demographics`, method: 'POST', body }
      : undefined;
  });

  readonly footfallDelta = computed(() =>
    computePercentDelta(
      this.footfallResource.hasValue() ? this.footfallResource.value().footfall : undefined,
      this.previousFootfallResource.hasValue()
        ? this.previousFootfallResource.value().footfall
        : undefined,
    ),
  );

  readonly dwellDelta = computed(() =>
    computePercentDelta(
      this.dwellResource.hasValue() ? this.dwellResource.value().avgDwellMinutes : undefined,
      this.previousDwellResource.hasValue()
        ? this.previousDwellResource.value().avgDwellMinutes
        : undefined,
    ),
  );

  readonly occupancyBuckets = computed(() =>
    this.occupancyResource.hasValue() ? this.occupancyResource.value().buckets : [],
  );

  readonly estimatedLiveOccupancy = computed<number | null>(() => {
    const buckets = this.occupancyBuckets();
    if (buckets.length === 0) {
      return null;
    }
    return Math.round(buckets[buckets.length - 1].avg);
  });

  readonly occupancyDelta = computed(() => {
    const buckets = this.occupancyBuckets();
    if (buckets.length < 2) {
      return null;
    }
    return computePercentDelta(buckets[buckets.length - 1].avg, buckets[buckets.length - 2].avg);
  });

  readonly demographicsBuckets = computed(() =>
    this.demographicsResource.hasValue() ? this.demographicsResource.value().buckets : [],
  );

  readonly demographicsTotals = computed(() => {
    const buckets = this.demographicsBuckets();
    let male = 0;
    let female = 0;
    for (const bucket of buckets) {
      male += bucket.male;
      female += bucket.female;
    }
    const total = male + female;
    return {
      male: Math.round(male),
      female: Math.round(female),
      malePercent: total > 0 ? Math.round((male / total) * 1000) / 10 : 0,
      femalePercent: total > 0 ? Math.round((female / total) * 1000) / 10 : 0,
    };
  });

  reloadAll(): void {
    this.footfallResource.reload();
    this.previousFootfallResource.reload();
    this.dwellResource.reload();
    this.previousDwellResource.reload();
    this.occupancyResource.reload();
    this.demographicsResource.reload();
  }
}

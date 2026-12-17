import { httpResource } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { EntryExitRecord, EntryExitResponse } from '../../core/models/api.models';
import { SiteService } from '../../core/sites/site.service';
import { formatDwellMinutes } from '../../core/utils/format.utils';

@Component({
  selector: 'app-entries',
  templateUrl: './entries.html',
  styleUrl: './entries.css',
})
export class Entries {
  private readonly siteService = inject(SiteService);

  /** Currently selected site record. */
  protected readonly selectedSite = this.siteService.selectedSite;

  /** Number of rows requested per page. */
  protected readonly pageSize = signal<number>(10);

  /** Available row-count options for the page size selector. */
  protected readonly pageSizeOptions = [10, 25, 50];

  /** Active 1-based page number, resetting to 1 whenever site, window, or pageSize changes. */
  protected readonly pageNumber = linkedSignal<unknown, number>({
    source: () => ({
      siteId: this.siteService.selectedSiteId(),
      window: this.siteService.timeWindows().current,
      pageSize: this.pageSize(),
    }),
    computation: () => 1,
  });

  /** Paginated entry-exit session resource for the active site and range. */
  protected readonly entriesResource = httpResource<EntryExitResponse>(() => {
    const siteId = this.siteService.selectedSiteId();
    if (!siteId) {
      return undefined;
    }
    const { current } = this.siteService.timeWindows();
    return {
      url: `${environment.apiBaseUrl}/api/analytics/entry-exit`,
      method: 'POST',
      body: {
        siteId,
        fromUtc: current.fromUtc,
        toUtc: current.toUtc,
        pageSize: this.pageSize(),
        pageNumber: this.pageNumber(),
      },
    };
  });

  /** Entry-exit rows for the current page. */
  protected readonly records = computed<EntryExitRecord[]>(() =>
    this.entriesResource.hasValue() ? this.entriesResource.value().records : [],
  );

  /** Total matching visitor records across all pages. */
  protected readonly totalRecords = computed(() =>
    this.entriesResource.hasValue() ? this.entriesResource.value().totalRecords : 0,
  );

  /** Total available pages for the active query. */
  protected readonly totalPages = computed(() =>
    this.entriesResource.hasValue() ? Math.max(1, this.entriesResource.value().totalPages) : 1,
  );

  /** Summary text indicating the current visible slice of records. */
  protected readonly rangeSummary = computed(() => {
    const total = this.totalRecords();
    if (total === 0) {
      return '0 records';
    }
    const start = (this.pageNumber() - 1) * this.pageSize() + 1;
    const end = Math.min(total, this.pageNumber() * this.pageSize());
    return `Showing ${start}–${end} of ${total.toLocaleString('en-US')}`;
  });

  /** Windowed page numbers rendered in the pagination bar. */
  protected readonly visiblePages = computed<number[]>(() => {
    const total = this.totalPages();
    const current = this.pageNumber();
    const start = Math.max(1, current - 1);
    const end = Math.min(total, start + 2);
    const adjustedStart = Math.max(1, end - 2);
    const pages: number[] = [];
    for (let p = adjustedStart; p <= end; p++) {
      pages.push(p);
    }
    return pages;
  });

  /** Shows ellipsis when hidden pages exist before the last page. */
  protected readonly showTrailingEllipsis = computed(() => {
    const pages = this.visiblePages();
    return pages.length > 0 && pages[pages.length - 1] < this.totalPages() - 1;
  });

  /** Shows a direct jump button to the final page when not in the visible window. */
  protected readonly showLastPage = computed(() => {
    const pages = this.visiblePages();
    return pages.length > 0 && pages[pages.length - 1] < this.totalPages();
  });

  /** Updates the page size when the rows-per-page selector changes. */
  protected onPageSizeChange(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if (value > 0) {
      this.pageSize.set(value);
    }
  }

  /** Navigates to the requested page within valid bounds. */
  protected goToPage(page: number): void {
    const clamped = Math.min(Math.max(1, page), this.totalPages());
    if (clamped !== this.pageNumber()) {
      this.pageNumber.set(clamped);
    }
  }

  /** Advances the query window and reloads the current table page. */
  protected refresh(): void {
    this.siteService.refreshTimeWindow();
    this.entriesResource.reload();
  }

  /** Formats visitor dwell time or returns a dash placeholder while active. */
  protected formatDwell(record: EntryExitRecord): string {
    if (record.exitUtc === null && record.dwellMinutes === null) {
      return '--';
    }
    return formatDwellMinutes(record.dwellMinutes);
  }

  /** Formats a UTC timestamp in the selected site's timezone, or returns a dash when null. */
  protected formatTime(utc: number | null, fallback: string | null): string {
    if (utc === null) {
      return '--';
    }
    const timeZone = this.selectedSite()?.timezone ?? 'UTC';
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date(utc));
    } catch {
      return fallback ?? '--';
    }
  }

  /** Derives up to two uppercase initials for a visitor's avatar circle. */
  protected initials(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }
}

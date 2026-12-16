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

  protected readonly selectedSite = this.siteService.selectedSite;
  protected readonly pageSize = signal<number>(10);
  protected readonly pageSizeOptions = [10, 25, 50];

  protected readonly pageNumber = linkedSignal<unknown, number>({
    source: () => ({
      siteId: this.siteService.selectedSiteId(),
      window: this.siteService.timeWindows().current,
      pageSize: this.pageSize(),
    }),
    computation: () => 1,
  });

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

  protected readonly records = computed<EntryExitRecord[]>(() =>
    this.entriesResource.hasValue() ? this.entriesResource.value().records : [],
  );
  protected readonly totalRecords = computed(() =>
    this.entriesResource.hasValue() ? this.entriesResource.value().totalRecords : 0,
  );
  protected readonly totalPages = computed(() =>
    this.entriesResource.hasValue() ? Math.max(1, this.entriesResource.value().totalPages) : 1,
  );

  protected readonly rangeSummary = computed(() => {
    const total = this.totalRecords();
    if (total === 0) {
      return '0 records';
    }
    const start = (this.pageNumber() - 1) * this.pageSize() + 1;
    const end = Math.min(total, this.pageNumber() * this.pageSize());
    return `Showing ${start}–${end} of ${total.toLocaleString('en-US')}`;
  });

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

  protected readonly showTrailingEllipsis = computed(() => {
    const pages = this.visiblePages();
    return pages.length > 0 && pages[pages.length - 1] < this.totalPages() - 1;
  });

  protected readonly showLastPage = computed(() => {
    const pages = this.visiblePages();
    return pages.length > 0 && pages[pages.length - 1] < this.totalPages();
  });

  protected onPageSizeChange(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if (value > 0) {
      this.pageSize.set(value);
    }
  }

  protected goToPage(page: number): void {
    const clamped = Math.min(Math.max(1, page), this.totalPages());
    if (clamped !== this.pageNumber()) {
      this.pageNumber.set(clamped);
    }
  }

  protected refresh(): void {
    this.siteService.refreshTimeWindow();
    this.entriesResource.reload();
  }

  protected formatDwell(record: EntryExitRecord): string {
    if (record.exitUtc === null && record.dwellMinutes === null) {
      return '--';
    }
    return formatDwellMinutes(record.dwellMinutes);
  }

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

  protected initials(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }
}

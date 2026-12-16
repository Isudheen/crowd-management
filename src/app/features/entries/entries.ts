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

  protected readonly records = computed<EntryExitRecord[]>(
    () => this.entriesResource.value()?.records ?? [],
  );
  protected readonly totalRecords = computed(
    () => this.entriesResource.value()?.totalRecords ?? 0,
  );
  protected readonly totalPages = computed(() =>
    Math.max(1, this.entriesResource.value()?.totalPages ?? 1),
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
    const start = Math.max(1, current - 2);
    const end = Math.min(total, start + 4);
    const adjustedStart = Math.max(1, end - 4);
    const pages: number[] = [];
    for (let p = adjustedStart; p <= end; p++) {
      pages.push(p);
    }
    return pages;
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
      return 'Active';
    }
    return formatDwellMinutes(record.dwellMinutes);
  }
}

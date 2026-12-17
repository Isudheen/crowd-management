import { httpResource } from '@angular/common/http';
import { computed, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { Site } from '../models/api.models';
import { DateRangePreset, getDateRangeWindow } from '../utils/time.utils';

@Injectable({ providedIn: 'root' })
export class SiteService {
  private readonly authService = inject(AuthService);

  private readonly sitesResource = httpResource<Site[]>(
    () => (this.authService.isAuthenticated() ? `${environment.apiBaseUrl}/api/sites` : undefined),
    { defaultValue: [] },
  );

  /** Available sites for the signed-in session. */
  readonly sites = computed<Site[]>(() =>
    this.authService.isAuthenticated() ? this.sitesResource.value() : [],
  );

  /** Loading state for the sites request. */
  readonly isLoading = this.sitesResource.isLoading;

  /** Error state if fetching sites failed. */
  readonly error = this.sitesResource.error;

  /** Active site identifier, defaulting to the first available site. */
  readonly selectedSiteId = linkedSignal<Site[], string | null>({
    source: this.sites,
    computation: (sites, previous) => {
      if (sites.length === 0) {
        return null;
      }
      const prevId = previous?.value;
      if (prevId && sites.some((s) => s.siteId === prevId)) {
        return prevId;
      }
      return sites[0].siteId;
    },
  });

  /** Full site record matching selectedSiteId. */
  readonly selectedSite = computed<Site | null>(() => {
    const id = this.selectedSiteId();
    return this.sites().find((s) => s.siteId === id) ?? null;
  });

  /** Selected date window preset. */
  readonly datePreset = signal<DateRangePreset>('today');
  private readonly referenceTime = signal(Date.now());

  /** Current and comparison UTC epoch-millisecond windows in the active site's timezone. */
  readonly timeWindows = computed(() =>
    getDateRangeWindow(
      this.datePreset(),
      this.selectedSite()?.timezone ?? 'UTC',
      this.referenceTime(),
    ),
  );

  /** Switches the active site. */
  selectSite(siteId: string): void {
    this.selectedSiteId.set(siteId);
  }

  /** Updates the date range preset and recalculates the anchor timestamp. */
  setDatePreset(preset: DateRangePreset): void {
    this.datePreset.set(preset);
    this.referenceTime.set(Date.now());
  }

  /** Advances the anchor timestamp to include the latest analytics data. */
  refreshTimeWindow(): void {
    this.referenceTime.update((prev) => Math.max(Date.now(), prev + 1));
  }

  /** Retries loading the sites list. */
  reloadSites(): void {
    this.sitesResource.reload();
  }
}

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

  readonly sites = computed<Site[]>(() =>
    this.authService.isAuthenticated() ? this.sitesResource.value() : [],
  );
  readonly isLoading = this.sitesResource.isLoading;
  readonly error = this.sitesResource.error;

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

  readonly selectedSite = computed<Site | null>(() => {
    const id = this.selectedSiteId();
    return this.sites().find((s) => s.siteId === id) ?? null;
  });

  readonly datePreset = signal<DateRangePreset>('today');
  private readonly referenceTime = signal(Date.now());

  readonly timeWindows = computed(() =>
    getDateRangeWindow(
      this.datePreset(),
      this.selectedSite()?.timezone ?? 'UTC',
      this.referenceTime(),
    ),
  );

  selectSite(siteId: string): void {
    this.selectedSiteId.set(siteId);
  }

  setDatePreset(preset: DateRangePreset): void {
    this.datePreset.set(preset);
    this.referenceTime.set(Date.now());
  }

  refreshTimeWindow(): void {
    this.referenceTime.set(Date.now());
  }

  reloadSites(): void {
    this.sitesResource.reload();
  }
}

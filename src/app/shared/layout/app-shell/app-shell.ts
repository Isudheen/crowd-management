import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { SocketService } from '../../../core/realtime/socket.service';
import { SiteService } from '../../../core/sites/site.service';
import { DateRangePreset } from '../../../core/utils/time.utils';
import { KloudspotLogo } from '../../components/kloudspot-logo/kloudspot-logo';
import { AlertsDrawer } from '../alerts-drawer/alerts-drawer';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AlertsDrawer, KloudspotLogo],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell {
  private readonly authService = inject(AuthService);
  private readonly siteService = inject(SiteService);
  private readonly socketService = inject(SocketService);
  private readonly router = inject(Router);

  protected readonly user = this.authService.user;
  protected readonly sites = this.siteService.sites;
  protected readonly selectedSiteId = this.siteService.selectedSiteId;
  protected readonly sitesLoading = this.siteService.isLoading;
  protected readonly sitesError = this.siteService.error;
  protected readonly datePreset = this.siteService.datePreset;
  protected readonly socketStatus = this.socketService.status;
  protected readonly unreadAlerts = this.socketService.unreadCount;
  protected readonly mobileMenuOpen = signal(false);
  protected readonly sidebarCollapsed = signal(false);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly pageTitle = computed(() =>
    this.currentUrl().includes('/entries') ? 'Crowd Entries' : 'Overview',
  );

  protected readonly userInitials = computed(() => {
    const name = this.user()?.name?.trim();
    if (!name) {
      return 'U';
    }
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });

  protected readonly datePresets: { value: DateRangePreset; label: string }[] = [
    { value: 'today', label: 'Today' },
    { value: 'last24h', label: 'Last 24 Hours' },
    { value: 'last7d', label: 'Last 7 Days' },
  ];

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected toggleSidebarCollapse(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  protected onSiteChange(event: Event): void {
    const siteId = (event.target as HTMLSelectElement).value;
    if (siteId) {
      this.siteService.selectSite(siteId);
    }
  }

  protected onPresetChange(event: Event): void {
    const preset = (event.target as HTMLSelectElement).value as DateRangePreset;
    this.siteService.setDatePreset(preset);
  }

  protected retrySites(): void {
    this.siteService.reloadSites();
  }

  protected toggleAlerts(): void {
    this.socketService.toggleDrawer();
  }

  protected signOut(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}

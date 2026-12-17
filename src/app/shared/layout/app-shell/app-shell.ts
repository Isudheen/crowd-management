import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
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
  host: {
    '(document:keydown.escape)': 'closeOverlays()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class AppShell {
  private readonly authService = inject(AuthService);
  private readonly siteService = inject(SiteService);
  private readonly socketService = inject(SocketService);
  private readonly router = inject(Router);
  private readonly userMenuContainer = viewChild<ElementRef<HTMLElement>>('userMenuContainer');

  /** Authenticated user claims for the profile badge. */
  protected readonly user = this.authService.user;

  /** Available sites for the header site selector. */
  protected readonly sites = this.siteService.sites;

  /** Currently selected site ID. */
  protected readonly selectedSiteId = this.siteService.selectedSiteId;

  /** Loading state for the sites list. */
  protected readonly sitesLoading = this.siteService.isLoading;

  /** Error state for the sites list. */
  protected readonly sitesError = this.siteService.error;

  /** Active time range preset. */
  protected readonly datePreset = this.siteService.datePreset;

  /** Live Socket.IO connection status. */
  protected readonly socketStatus = this.socketService.status;

  /** Unread real-time alert count. */
  protected readonly unreadAlerts = this.socketService.unreadCount;

  /** Controls the mobile navigation drawer visibility. */
  protected readonly mobileMenuOpen = signal(false);

  /** Controls collapsed rail state on desktop viewports. */
  protected readonly sidebarCollapsed = signal(false);

  /** Controls the header user profile dropdown menu visibility. */
  protected readonly userMenuOpen = signal(false);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  /** Heading label derived from the active child route. */
  protected readonly pageTitle = computed(() =>
    this.currentUrl().includes('/entries') ? 'Crowd Entries' : 'Overview',
  );

  /** Two-letter initials rendered inside the header user avatar. */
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

  /** Preset options for the time range dropdown. */
  protected readonly datePresets: { value: DateRangePreset; label: string }[] = [
    { value: 'today', label: 'Today' },
    { value: 'last24h', label: 'Last 24 Hours' },
    { value: 'last7d', label: 'Last 7 Days' },
  ];

  /** Toggles the mobile navigation drawer. */
  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  /** Closes the mobile navigation drawer. */
  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  /** Toggles the desktop sidebar collapsed state. */
  protected toggleSidebarCollapse(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  /** Toggles the header user profile menu. */
  protected toggleUserMenu(): void {
    this.userMenuOpen.update((open) => !open);
  }

  /** Closes the header user profile menu. */
  protected closeUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  /** Closes transient navigation and profile overlays. */
  protected closeOverlays(): void {
    this.closeUserMenu();
    this.closeMobileMenu();
  }

  /** Closes the user menu when clicking outside its container. */
  protected onDocumentClick(event: MouseEvent): void {
    if (!this.userMenuOpen()) {
      return;
    }
    const container = this.userMenuContainer()?.nativeElement;
    const target = event.target as Node | null;
    if (container && target && !container.contains(target)) {
      this.closeUserMenu();
    }
  }

  /** Updates the selected site when the header dropdown changes. */
  protected onSiteChange(event: Event): void {
    const siteId = (event.target as HTMLSelectElement).value;
    if (siteId) {
      this.siteService.selectSite(siteId);
    }
  }

  /** Updates the active time range preset from the dropdown. */
  protected onPresetChange(event: Event): void {
    const preset = (event.target as HTMLSelectElement).value as DateRangePreset;
    this.siteService.setDatePreset(preset);
  }

  /** Retries fetching the site list after an error. */
  protected retrySites(): void {
    this.siteService.reloadSites();
  }

  /** Opens or closes the live alerts drawer. */
  protected toggleAlerts(): void {
    this.closeUserMenu();
    this.socketService.toggleDrawer();
  }

  /** Ends the current session and redirects to the login page. */
  protected signOut(): void {
    this.closeUserMenu();
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}

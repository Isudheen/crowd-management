import { Component, computed, inject, signal } from '@angular/core';
import { SocketService } from '../../../core/realtime/socket.service';

@Component({
  selector: 'app-alerts-drawer',
  templateUrl: './alerts-drawer.html',
  styleUrl: './alerts-drawer.css',
  host: {
    '(document:keydown.escape)': 'socket.closeDrawer()',
  },
})
export class AlertsDrawer {
  /** Real-time socket state backing the drawer visibility and alert feed. */
  protected readonly socket = inject(SocketService);

  /** Filters alerts to the active site when enabled. */
  protected readonly currentSiteOnly = signal(false);

  /** Alerts list matching the active scope filter. */
  protected readonly displayedAlerts = computed(() =>
    this.currentSiteOnly() ? this.socket.filteredAlerts() : this.socket.alerts(),
  );

  /** Switches between showing all sites or only the selected site. */
  protected setScope(siteOnly: boolean): void {
    this.currentSiteOnly.set(siteOnly);
  }

  /** Formats an epoch timestamp into a readable alert date and 24-hour time. */
  protected formatDateTime(ts: number): string {
    const date = new Date(ts);
    const datePart = new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: '2-digit',
      year: 'numeric',
    }).format(date);
    const timePart = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
    return `${datePart.replace(',', '')} ${timePart}`;
  }

  /** Maps a socket direction value into a past-tense action label. */
  protected actionText(direction: string): string {
    return direction === 'exit' ? 'Exited' : 'Entered';
  }
}

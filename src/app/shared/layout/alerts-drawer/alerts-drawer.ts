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
  protected readonly socket = inject(SocketService);
  protected readonly currentSiteOnly = signal(false);

  protected readonly displayedAlerts = computed(() =>
    this.currentSiteOnly() ? this.socket.filteredAlerts() : this.socket.alerts(),
  );

  protected setScope(siteOnly: boolean): void {
    this.currentSiteOnly.set(siteOnly);
  }

  protected formatTimestamp(ts: number): string {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(ts));
  }
}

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

  protected actionText(direction: string): string {
    return direction === 'exit' ? 'Exited' : 'Entered';
  }
}

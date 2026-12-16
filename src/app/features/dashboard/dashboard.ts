import { Component, inject } from '@angular/core';
import { SiteService } from '../../core/sites/site.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private readonly siteService = inject(SiteService);

  protected readonly selectedSite = this.siteService.selectedSite;
  protected readonly datePreset = this.siteService.datePreset;
  protected readonly timeWindows = this.siteService.timeWindows;
}

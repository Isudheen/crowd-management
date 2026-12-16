import { Component, inject } from '@angular/core';
import { SiteService } from '../../core/sites/site.service';

@Component({
  selector: 'app-entries',
  templateUrl: './entries.html',
  styleUrl: './entries.css',
})
export class Entries {
  private readonly siteService = inject(SiteService);

  protected readonly selectedSite = this.siteService.selectedSite;
}

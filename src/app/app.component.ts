import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';

import { CHURCH_LINKS, injectChurchInfo } from './shared/church-info';
import { SiteHeaderComponent } from './shared/components/site-header/site-header.component';
import { SeoService } from './shared/services/seo.service';

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule, SiteHeaderComponent],
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  private readonly seo = inject(SeoService);
  private readonly churchInfo = injectChurchInfo();

  readonly churchName = this.churchInfo.name;
  readonly churchAbbreviation = this.churchInfo.abbreviation;
  readonly churchLinks = CHURCH_LINKS;
  readonly logoAlt = `${$localize`:@@shell.logoAlt:Лого`} ${this.churchName}`;

  readonly today = Date.now();

  constructor() {
    this.seo.setSiteJsonLd();
  }
}

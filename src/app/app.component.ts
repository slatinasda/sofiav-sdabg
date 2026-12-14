import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NgbCollapse } from '@ng-bootstrap/ng-bootstrap';
import { RouteProgressComponent } from './shared/components/route-progress/route-progress.component';
import { CurrentQuarterService } from './sabbath-school/current-quarter.service';
import { injectChurchInfo } from './shared/church-info';
import { SeoService } from './shared/services/seo.service';
import { ThemeSwitcherComponent } from './shared/components/theme-switcher/theme-switcher.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    NgbCollapse,
    ThemeSwitcherComponent,
    RouteProgressComponent,
  ],
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent {
  mobileMenuOpen = false;

  private readonly seo = inject(SeoService);
  private readonly churchInfo = injectChurchInfo();
  readonly churchName = this.churchInfo.name;
  readonly churchFamilyName = this.churchInfo.familyName;
  readonly churchPlaceName = this.churchInfo.placeName;
  readonly churchAbbreviation = this.churchInfo.abbreviation;

  readonly today = Date.now();
  readonly sabbathSchoolLink: string;

  constructor(private quarterService: CurrentQuarterService) {
    this.sabbathSchoolLink = `/sabbath-school/${this.quarterService.yearAndQuarter()}`;
    this.seo.setSiteJsonLd();
  }

  hideMobileMenu() {
    this.mobileMenuOpen = false;
  }
}

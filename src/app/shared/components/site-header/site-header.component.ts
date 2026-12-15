import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import {
  NgbCollapse,
  NgbDropdown,
  NgbDropdownItem,
  NgbDropdownMenu,
  NgbDropdownToggle,
} from '@ng-bootstrap/ng-bootstrap';
import { filter, map } from 'rxjs';

import { AppLocale, resolveAppLocale } from '../../../i18n/locale';
import { CurrentQuarterService } from '../../../sabbath-school/current-quarter.service';
import { injectChurchInfo } from '../../church-info';
import {
  NavEntry,
  NavGroup,
  NavLeaf,
  buildSiteNav,
  isNavGroup,
  isNavGroupActive,
  isNavLeaf,
  isNavLeafActive,
} from '../../nav/site-nav';
import { RouteProgressComponent } from '../route-progress/route-progress.component';
import { SitePreferencesComponent } from '../site-preferences/site-preferences.component';

const HEADER_LOGO_BY_LOCALE: Record<AppLocale, string> = {
  bg: 'assets/img/logos/sda-logo-bg.svg',
  en: 'assets/img/logos/sda-logo.svg',
};

@Component({
  selector: 'app-site-header',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    NgbCollapse,
    NgbDropdown,
    NgbDropdownToggle,
    NgbDropdownMenu,
    NgbDropdownItem,
    SitePreferencesComponent,
    RouteProgressComponent,
  ],
  templateUrl: './site-header.component.html',
  styleUrls: ['./site-header.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteHeaderComponent {
  private readonly router = inject(Router);
  private readonly churchInfo = injectChurchInfo();
  private readonly quarterService = inject(CurrentQuarterService);
  private readonly locale = resolveAppLocale(inject(LOCALE_ID));

  protected readonly churchFamilyName = this.churchInfo.familyName;
  protected readonly churchPlaceName = this.churchInfo.placeName;
  protected readonly headerLogoSrc = HEADER_LOGO_BY_LOCALE[this.locale];
  protected readonly nav = buildSiteNav(`/sabbath-school/${this.quarterService.yearAndQuarter()}`);
  protected readonly mobileMenuOpen = signal(false);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  private readonly activeGroupId = computed(() => {
    const url = this.currentUrl();
    const activeGroup = this.nav.find(
      (entry): entry is NavGroup => isNavGroup(entry) && isNavGroupActive(entry, url),
    );
    return activeGroup?.id ?? null;
  });

  private readonly expandedGroupId = signal<string | null>(null);

  constructor() {
    effect(() => this.expandedGroupId.set(this.activeGroupId()));
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected hideMobileMenu(): void {
    this.mobileMenuOpen.set(false);
    this.expandedGroupId.set(this.activeGroupId());
  }

  protected isGroup(entry: NavEntry): entry is NavGroup {
    return isNavGroup(entry);
  }

  protected isLeaf(entry: NavEntry): entry is NavLeaf {
    return isNavLeaf(entry);
  }

  protected isLeafActive(leaf: NavLeaf): boolean {
    return isNavLeafActive(leaf, this.currentUrl());
  }

  protected isGroupActive(group: NavGroup): boolean {
    return isNavGroupActive(group, this.currentUrl());
  }

  protected isGroupExpanded(group: NavGroup): boolean {
    return this.expandedGroupId() === group.id;
  }

  protected toggleGroup(group: NavGroup): void {
    this.expandedGroupId.update((current) => (current === group.id ? null : group.id));
  }

  protected trackEntry(_index: number, entry: NavEntry): string {
    return entry.id;
  }
}

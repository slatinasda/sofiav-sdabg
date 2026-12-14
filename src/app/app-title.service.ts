import { Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';

import { injectChurchInfo } from './shared/church-info';

@Injectable()
export class AppTitleService {
  private readonly churchInfo = injectChurchInfo();

  constructor(private titleService: Title) {}

  setTitle(pageTitle: string, appendSiteName = true): void {
    if (!pageTitle) {
      this.titleService.setTitle(this.churchInfo.shortName);
      return;
    }

    const title = appendSiteName ? `${pageTitle} | ${this.churchInfo.shortName}` : pageTitle;
    this.titleService.setTitle(title);
  }
}

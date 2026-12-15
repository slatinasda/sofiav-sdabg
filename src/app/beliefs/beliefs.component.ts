import { Component, ElementRef, OnInit, afterNextRender, inject } from '@angular/core';
import { RouterModule } from '@angular/router';

import { provideReaderSettings } from '../shared/components/reader-settings/reader-settings.service';
import { getOgImage, SeoService } from '../shared/services/seo.service';
import { BELIEF_CATEGORIES, BeliefCategory } from './beliefs-categories';

@Component({
  standalone: true,
  imports: [RouterModule],
  selector: 'app-beliefs',
  templateUrl: './beliefs.component.html',
  styleUrls: ['./beliefs.component.scss'],
  // Shared reader settings across categories.
  providers: [provideReaderSettings('beliefs')],
})
export class BeliefsComponent implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly categories = BELIEF_CATEGORIES;

  constructor() {
    // Keep the active pill visible in the horizontal scroller.
    afterNextRender(() =>
      this.host.nativeElement
        .querySelector('.belief-pill.is-active')
        ?.scrollIntoView({ inline: 'center', block: 'nearest' }),
    );
  }

  protected trackByPath(_index: number, category: BeliefCategory): string {
    return category.path;
  }

  ngOnInit(): void {
    this.seo.setPageMeta({
      title: $localize`:@@beliefs.seo.title:Вярвания`,
      socialTitle: $localize`:@@beliefs.seo.socialTitle:Вярвания: 28 библейски учения`,
      description: $localize`:@@beliefs.seo.description:28-те основни библейски учения на Адвентистите от седмия ден, подредени в 6 теми: Бог, човекът, спасението, църквата, християнският живот и последните събития.`,
      path: 'beliefs',
      image: getOgImage('beliefs'),
      keywords: [
        $localize`:@@beliefs.seo.keyword.adventistBeliefs:адвентни вярвания`,
        $localize`:@@beliefs.seo.keyword.biblicalTeachings:библейски учения`,
        $localize`:@@beliefs.seo.keyword.teachings28:28 учения`,
        $localize`:@@beliefs.seo.keyword.christianFaith:християнска вяра`,
        $localize`:@@beliefs.seo.keyword.seventhDayAdventist:адвентисти от седмия ден`,
      ],
    });
  }
}

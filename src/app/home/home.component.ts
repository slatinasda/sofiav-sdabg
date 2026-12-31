import { Component, inject, OnInit } from '@angular/core';

import { CHURCH_LINKS } from '../shared/church-info';
import { getOgImage, SeoService } from '../shared/services/seo.service';
import { ChurchAgendaService } from './services/church-agenda.service';
import { ChurchScheduleComponent } from './church-schedule/church-schedule.component';
import { HomeHeroComponent } from './hero/home-hero.component';
import { LatestPostsComponent } from './latest-posts/latest-posts.component';
import { LatestSermonsComponent } from './latest-sermons/latest-sermons.component';
import { LiveStreamComponent } from './live-stream/live-stream.component';

@Component({
  standalone: true,
  imports: [
    HomeHeroComponent,
    LiveStreamComponent,
    ChurchScheduleComponent,
    LatestSermonsComponent,
    LatestPostsComponent,
  ],
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  providers: [ChurchAgendaService],
})
export class HomeComponent implements OnInit {
  private readonly seo = inject(SeoService);

  protected readonly churchLinks = CHURCH_LINKS;

  ngOnInit(): void {
    this.seo.setPageMeta({
      title: $localize`:@@home.seo.title:Адвентна Църква Слатина | Богослужения в събота`,
      appendSiteName: false,
      socialTitle: $localize`:@@home.seo.socialTitle:Съботно училище, богослужение и проповеди на живо`,
      description: $localize`:@@home.seo.description:В кв. Слатина, София. Всяка събота: съботно училище и богослужение; през седмицата: проповеди, песни и блог. Заповядайте!`,
      path: '',
      image: getOgImage('default'),
      keywords: [
        $localize`:@@home.seo.keyword.adventistChurch:адвентна църква Слатина`,
        $localize`:@@home.seo.keyword.churchSlatina:църква Слатина`,
        $localize`:@@home.seo.keyword.sabbathSchool:съботно училище`,
        $localize`:@@home.seo.keyword.worshipSofia:богослужение София`,
        $localize`:@@home.seo.keyword.seventhDayAdventist:адвентисти от седмия ден`,
      ],
    });
  }
}

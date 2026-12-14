import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { getOgImage, SeoService } from '../shared/services/seo.service';

interface BeliefCategory {
  readonly path: string;
  readonly title: string;
  readonly icon: string;
  readonly teachingsCount: number;
}

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule],
  selector: 'app-beliefs',
  templateUrl: './beliefs.component.html',
  styleUrls: ['./beliefs.component.scss'],
})
export class BeliefsComponent implements OnInit {
  private readonly seo = inject(SeoService);

  readonly categories: readonly BeliefCategory[] = [
    {
      path: 'god',
      title: $localize`:@@beliefs.category.god:Бог`,
      icon: 'fa-dove',
      teachingsCount: 5,
    },
    {
      path: 'humanity',
      title: $localize`:@@beliefs.category.humanity:Човека`,
      icon: 'fa-users',
      teachingsCount: 2,
    },
    {
      path: 'salvation',
      title: $localize`:@@beliefs.category.salvation:Спасението`,
      icon: 'fa-life-ring',
      teachingsCount: 4,
    },
    {
      path: 'church',
      title: $localize`:@@beliefs.category.church:Църквата`,
      icon: 'fa-church',
      teachingsCount: 7,
    },
    {
      path: 'living',
      title: $localize`:@@beliefs.category.living:Християнския живот`,
      icon: 'fa-hands-helping',
      teachingsCount: 5,
    },
    {
      path: 'restoration',
      title: $localize`:@@beliefs.category.restoration:Събитията от последното време`,
      icon: 'fa-hourglass-half',
      teachingsCount: 5,
    },
  ];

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

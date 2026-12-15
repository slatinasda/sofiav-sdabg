import { Component, inject, OnInit } from '@angular/core';
import { SeoService } from '../../shared/services/seo.service';
import { BibleGatewayUrlPipe, BibleRefLabelPipe } from '../bible-ref.pipe';
import { BeliefReaderComponent } from '../belief-reader/belief-reader.component';
import { doctrinePageMeta } from '../doctrine-seo';
import { TeachingDirective } from '../teaching.directive';

@Component({
  standalone: true,
  imports: [BeliefReaderComponent, TeachingDirective, BibleGatewayUrlPipe, BibleRefLabelPipe],
  selector: 'app-doctrine-of-living',
  templateUrl: './doctrine-of-living.component.html',
  styleUrls: ['./doctrine-of-living.component.scss'],
})
export class DoctrineOfLivingComponent implements OnInit {
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.setPageMeta(
      doctrinePageMeta({
        slug: 'living',
        title: $localize`:@@beliefs.living.seo.title:Християнският живот`,
        description: $localize`:@@beliefs.living.seo.description:Християнският живот се изразява в любов, послушание и служба. Научете основните библейски принципи за ежедневния живот с Бога.`,
        keywords: [
          $localize`:@@beliefs.living.seo.keyword.christianLife:християнски живот`,
          $localize`:@@beliefs.living.seo.keyword.love:любов`,
          $localize`:@@beliefs.living.seo.keyword.obedience:послушание`,
          $localize`:@@beliefs.living.seo.keyword.service:служба`,
          $localize`:@@beliefs.living.seo.keyword.spiritualGrowth:духовен растеж`,
        ],
      }),
    );
  }
}

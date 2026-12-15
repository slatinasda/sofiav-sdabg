import { Component, inject, OnInit } from '@angular/core';
import { SeoService } from '../../shared/services/seo.service';
import { BibleGatewayUrlPipe, BibleRefLabelPipe } from '../bible-ref.pipe';
import { BeliefReaderComponent } from '../belief-reader/belief-reader.component';
import { doctrinePageMeta } from '../doctrine-seo';
import { TeachingDirective } from '../teaching.directive';

@Component({
  standalone: true,
  imports: [BeliefReaderComponent, TeachingDirective, BibleGatewayUrlPipe, BibleRefLabelPipe],
  selector: 'app-doctrine-of-humanity',
  templateUrl: './doctrine-of-humanity.component.html',
  styleUrls: ['./doctrine-of-humanity.component.scss'],
})
export class DoctrineOfHumanityComponent implements OnInit {
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.setPageMeta(
      doctrinePageMeta({
        slug: 'humanity',
        title: $localize`:@@beliefs.humanity.seo.title:Човекът`,
        description: $localize`:@@beliefs.humanity.seo.description:Човекът е създаден по Божи образ с достойнство, свобода и призвание. Научете какво учи Библията за произхода и смисъла на човешкия живот.`,
        keywords: [
          $localize`:@@beliefs.humanity.seo.keyword.humanity:човекът`,
          $localize`:@@beliefs.humanity.seo.keyword.creation:сътворение`,
          $localize`:@@beliefs.humanity.seo.keyword.imageOfGod:Божи образ`,
          $localize`:@@beliefs.humanity.seo.keyword.meaningOfLife:смисъл на живота`,
        ],
      }),
    );
  }
}

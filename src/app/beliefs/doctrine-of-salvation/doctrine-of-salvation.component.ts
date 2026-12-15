import { Component, inject, OnInit } from '@angular/core';
import { SeoService } from '../../shared/services/seo.service';
import { BibleGatewayUrlPipe, BibleRefLabelPipe } from '../bible-ref.pipe';
import { BeliefReaderComponent } from '../belief-reader/belief-reader.component';
import { doctrinePageMeta } from '../doctrine-seo';
import { TeachingDirective } from '../teaching.directive';

@Component({
  standalone: true,
  imports: [BeliefReaderComponent, TeachingDirective, BibleGatewayUrlPipe, BibleRefLabelPipe],
  selector: 'app-doctrine-of-salvation',
  templateUrl: './doctrine-of-salvation.component.html',
  styleUrls: ['./doctrine-of-salvation.component.scss'],
})
export class DoctrineOfSalvationComponent implements OnInit {
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.setPageMeta(
      doctrinePageMeta({
        slug: 'salvation',
        title: $localize`:@@beliefs.salvation.seo.title:Спасението`,
        description: $localize`:@@beliefs.salvation.seo.description:Спасението е дар по благодат чрез вяра в Исус Христос. Разберете Божия план за спасение, покаянието и новия живот.`,
        keywords: [
          $localize`:@@beliefs.salvation.seo.keyword.salvation:спасение`,
          $localize`:@@beliefs.salvation.seo.keyword.grace:благодат`,
          $localize`:@@beliefs.salvation.seo.keyword.faithInJesus:вяра в Исус`,
          $localize`:@@beliefs.salvation.seo.keyword.repentance:покаяние`,
          $localize`:@@beliefs.salvation.seo.keyword.newLife:нов живот`,
        ],
      }),
    );
  }
}

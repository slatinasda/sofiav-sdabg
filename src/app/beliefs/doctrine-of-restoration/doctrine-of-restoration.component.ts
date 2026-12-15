import { Component, inject, OnInit } from '@angular/core';
import { SeoService } from '../../shared/services/seo.service';
import { BibleGatewayUrlPipe, BibleRefLabelPipe } from '../bible-ref.pipe';
import { BeliefReaderComponent } from '../belief-reader/belief-reader.component';
import { doctrinePageMeta } from '../doctrine-seo';
import { TeachingDirective } from '../teaching.directive';

@Component({
  standalone: true,
  imports: [BeliefReaderComponent, TeachingDirective, BibleGatewayUrlPipe, BibleRefLabelPipe],
  selector: 'app-doctrine-of-restoration',
  templateUrl: './doctrine-of-restoration.component.html',
  styleUrls: ['./doctrine-of-restoration.component.scss'],
})
export class DoctrineOfRestorationComponent implements OnInit {
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.setPageMeta(
      doctrinePageMeta({
        slug: 'restoration',
        title: $localize`:@@beliefs.restoration.seo.title:Последните събития`,
        description: $localize`:@@beliefs.restoration.seo.description:Библията говори за Второто пришествие, възкресението и новото творение. Вижте какво учи Писанието за последните събития.`,
        keywords: [
          $localize`:@@beliefs.restoration.seo.keyword.lastDayEvents:последни събития`,
          $localize`:@@beliefs.restoration.seo.keyword.secondComing:Второ пришествие`,
          $localize`:@@beliefs.restoration.seo.keyword.resurrection:възкресение`,
          $localize`:@@beliefs.restoration.seo.keyword.newCreation:ново творение`,
        ],
      }),
    );
  }
}

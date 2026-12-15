import { Component, inject, OnInit } from '@angular/core';
import { SeoService } from '../../shared/services/seo.service';
import { BibleGatewayUrlPipe, BibleRefLabelPipe } from '../bible-ref.pipe';
import { BeliefReaderComponent } from '../belief-reader/belief-reader.component';
import { doctrinePageMeta } from '../doctrine-seo';
import { TeachingDirective } from '../teaching.directive';

@Component({
  standalone: true,
  imports: [BeliefReaderComponent, TeachingDirective, BibleGatewayUrlPipe, BibleRefLabelPipe],
  selector: 'app-doctrine-of-church',
  templateUrl: './doctrine-of-church.component.html',
  styleUrls: ['./doctrine-of-church.component.scss'],
})
export class DoctrineOfChurchComponent implements OnInit {
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.setPageMeta(
      doctrinePageMeta({
        slug: 'church',
        title: $localize`:@@beliefs.church.seo.title:Църквата`,
        description: $localize`:@@beliefs.church.seo.description:Църквата е Христовото тяло, общност от вярващи, призвана да обича, служи и свидетелства. Научете библейското учение за църквата.`,
        keywords: [
          $localize`:@@beliefs.church.seo.keyword.church:църква`,
          $localize`:@@beliefs.church.seo.keyword.bodyOfChrist:Христовото тяло`,
          $localize`:@@beliefs.church.seo.keyword.community:общност`,
          $localize`:@@beliefs.church.seo.keyword.service:служене`,
          $localize`:@@beliefs.church.seo.keyword.witness:свидетелство`,
        ],
      }),
    );
  }
}

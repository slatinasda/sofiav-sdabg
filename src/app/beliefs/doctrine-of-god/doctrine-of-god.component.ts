import { Component, inject, OnInit } from '@angular/core';
import { SeoService } from '../../shared/services/seo.service';
import { BibleGatewayUrlPipe, BibleRefLabelPipe } from '../bible-ref.pipe';
import { BeliefReaderComponent } from '../belief-reader/belief-reader.component';
import { doctrinePageMeta } from '../doctrine-seo';
import { TeachingDirective } from '../teaching.directive';

@Component({
  standalone: true,
  imports: [BeliefReaderComponent, TeachingDirective, BibleGatewayUrlPipe, BibleRefLabelPipe],
  selector: 'app-doctrine-of-god',
  templateUrl: './doctrine-of-god.component.html',
  styleUrls: ['./doctrine-of-god.component.scss'],
})
export class DoctrineOfGodComponent implements OnInit {
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.setPageMeta(
      doctrinePageMeta({
        slug: 'god',
        title: $localize`:@@beliefs.god.seo.title:Бог`,
        description: $localize`:@@beliefs.god.seo.description:Бог е един, вечен и всемогъщ: Отец, Син и Свети Дух. Разберете библейското учение за Бога, Неговия характер и Неговите дела.`,
        keywords: [
          $localize`:@@beliefs.god.seo.keyword.god:Бог`,
          $localize`:@@beliefs.god.seo.keyword.trinity:Света Троица`,
          $localize`:@@beliefs.god.seo.keyword.father:Отец`,
          $localize`:@@beliefs.god.seo.keyword.son:Син`,
          $localize`:@@beliefs.god.seo.keyword.holySpirit:Свети Дух`,
        ],
      }),
    );
  }
}

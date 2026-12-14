import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { LoadingComponent } from '../../shared/components/loading/loading.component';
import { CommonModule } from '@angular/common';
import { Observable, catchError, finalize, forkJoin, map, of } from 'rxjs';
import { SabbathSchoolApiService } from '../sabbath-school-api.service';
import { SeoService } from '../../shared/services/seo.service';
import { Quarterly } from '../interfaces/quarterly.interface';
import { SABBATH_SCHOOL_PAGE_META } from '../sabbath-school-seo';

interface GroupedQuarterly {
  name: string;
  order: number;
  quarterlies: Quarterly[];
}

const SKELETON_CARD_COUNT = 8;

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule, LoadingComponent],
  selector: 'app-sabbath-school-quarterlies',
  templateUrl: './sabbath-school-quarterlies.component.html',
  styleUrls: ['./sabbath-school-quarterlies.component.scss'],
})
export class SabbathSchoolQuarterliesComponent implements OnInit {
  loading = false;
  readonly skeletonCards = Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => index);
  quarterlies: Quarterly[] = [];
  groupedQuarterlies: GroupedQuarterly[] = [];
  hasQuarterlyGroups = false;

  constructor(
    private api: SabbathSchoolApiService,
    private router: Router,
    private seo: SeoService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.seo.setPageMeta(SABBATH_SCHOOL_PAGE_META);
    this.getQuarterlies();
  }

  getQuarterlies(): void {
    this.loading = true;
    this.api.getQuarterlies().subscribe({
      next: (data: Quarterly[]) => {
        this.quarterlies = data;
        const groups = this.groupQuarterlies(data);
        this.hasQuarterlyGroups = groups.length > 0;
        this.loadReadableGroups(groups);
      },
      error: () => {
        this.finishLoading();
      },
    });
  }

  private groupQuarterlies(quarterlies: Quarterly[]): GroupedQuarterly[] {
    const groups = new Map<string, GroupedQuarterly>();
    const ungrouped: Quarterly[] = [];

    for (const quarterly of quarterlies) {
      if (!quarterly.quarterly_group) {
        ungrouped.push(quarterly);
        continue;
      }

      const { name, order } = quarterly.quarterly_group;
      const existing = groups.get(name);
      if (existing) {
        existing.quarterlies.push(quarterly);
      } else {
        groups.set(name, { name, order, quarterlies: [quarterly] });
      }
    }

    const grouped = [...groups.values()].sort((a, b) => a.order - b.order);
    if (grouped.length && ungrouped.length) {
      grouped[0].quarterlies.push(...ungrouped);
    }

    return grouped;
  }

  // Groups whose lessons are PDF-only cannot be read in this app, so hide them.
  private loadReadableGroups(groups: GroupedQuarterly[]): void {
    this.groupedQuarterlies = [];

    if (!groups.length) {
      this.finishLoading();
      return;
    }

    forkJoin(groups.map((group) => this.hasReadableLessons(group)))
      .pipe(finalize(() => this.finishLoading()))
      .subscribe((readable) => {
        this.groupedQuarterlies = groups.filter((_, index) => readable[index]);
      });
  }

  private hasReadableLessons(group: GroupedQuarterly): Observable<boolean> {
    const [latestQuarterly] = group.quarterlies;
    if (!latestQuarterly) {
      return of(false);
    }

    return this.api.getQuarterly(latestQuarterly.id).pipe(
      map((detail) => detail.lessons.some(({ pdfOnly }) => !pdfOnly)),
      catchError(() => of(false)),
    );
  }

  private finishLoading(): void {
    this.loading = false;
    this.cdr.markForCheck();
  }

  protected get showEmptyState(): boolean {
    if (this.loading) {
      return false;
    }

    if (!this.quarterlies.length) {
      return true;
    }

    return this.hasQuarterlyGroups && !this.groupedQuarterlies.length;
  }

  navigateToQuarterly(quarterlyId: string): void {
    this.router.navigate(['/sabbath-school', quarterlyId]);
  }
}

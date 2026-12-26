import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  LOCALE_ID,
  inject,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router, RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { BlogApiService } from '../blog-api.service';
import { getOgImage, SeoService } from '../../shared/services/seo.service';
import type { BlogCategory, BlogPostSummary } from '../interfaces/blog-post.interface';
import { BlogPostCardComponent } from '../blog-post-card/blog-post-card.component';
import { LanguageAlternatesService } from '../../i18n/language-alternates.service';
import { resolveAppLocale } from '../../i18n/locale';
import type { AppLocale, LocaleAlternates } from '../../i18n/locale';
import { scrollToTop } from '../../shared/scroll-to-top';
import { CategoryChipsFitDirective } from './category-chips-fit.directive';
import { BulgarianOnlyBadgeComponent } from '../../shared/components/bulgarian-only-badge/bulgarian-only-badge.component';

type BlogListFilter = { type: 'none' } | { type: 'category'; value: string };

const SEARCH_DEBOUNCE_MS = 300;
const FULL_TEXT_SEARCH_KEY = 'blog-full-text-search';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    BlogPostCardComponent,
    CategoryChipsFitDirective,
    BulgarianOnlyBadgeComponent,
  ],
  selector: 'app-blog-list',
  templateUrl: './blog-list.component.html',
  styleUrls: ['./blog-list.component.scss'],
})
export class BlogListComponent implements OnInit {
  posts: BlogPostSummary[] = [];
  page = 1;
  totalPages = 1;
  filter: BlogListFilter = { type: 'none' };
  categories: BlogCategory[] = [];
  // Subset of `categories` that fits on one line next to "All" and the "+N more" pill.
  visibleCategories: BlogCategory[] = [];

  searchQuery = '';
  categoriesExpanded = false;
  categoryCounts: Record<string, number> = {};

  fullTextSearch = false;
  fullTextIndexLoading = false;

  protected readonly allCategoryLabel = $localize`:@@blog.categories.all:Всички`;
  protected readonly lessLabel = $localize`:@@blog.categories.less:По-малко`;
  protected readonly moreLabel = $localize`:@@blog.categories.more:още`;

  private fullTextIndex: Map<string, string> | null = null;
  private readonly locale: AppLocale = resolveAppLocale(inject(LOCALE_ID));
  private readonly api = inject(BlogApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly alternates = inject(LanguageAlternatesService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private routeFilteredPosts: BlogPostSummary[] = [];
  private pageParam = 1;
  private readonly searchInput$ = new Subject<string>();

  get rssHref(): string {
    return this.seo.rssPath;
  }

  get searchPlaceholder(): string {
    return this.fullTextSearch
      ? $localize`:@@blog.search.placeholder.full:Заглавие и текст…`
      : $localize`:@@blog.search.placeholder.title:По заглавие…`;
  }

  protected isFallback(post: BlogPostSummary): boolean {
    return post.lang !== this.locale;
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.alternates.clear());
    this.loadFullTextPreference();
    this.loadCategories();

    this.searchInput$
      .pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => void this.applyDisplay());

    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => this.handleRouteParams(params));
  }

  onSearchChange(): void {
    this.searchInput$.next(this.searchQuery);
  }

  clearSearch(): void {
    if (!this.searchQuery) {
      return;
    }

    this.searchQuery = '';
    void this.applyDisplay();
  }

  clearAllFilters(): void {
    this.searchQuery = '';
    if (this.filter.type === 'category') {
      void this.router.navigate(['/blog']);
      return;
    }

    void this.applyDisplay();
  }

  toggleCategories(): void {
    this.categoriesExpanded = !this.categoriesExpanded;
  }

  // Expanded shows every category (wrapping); collapsed shows only what fits on one line.
  get shownCategories(): BlogCategory[] {
    return this.categoriesExpanded ? this.categories : this.visibleCategories;
  }

  get hiddenCategoryCount(): number {
    return this.categories.length - this.visibleCategories.length;
  }

  get activeCategory(): string | null {
    return this.filter.type === 'category' ? this.filter.value : null;
  }

  onFullTextSearchToggle(enabled: boolean): void {
    if (this.fullTextSearch === enabled) {
      return;
    }

    this.fullTextSearch = enabled;
    this.saveFullTextPreference();
    void this.applyDisplay();
  }

  // Category is already shown on the filter pill, so the page <title>/meta description
  // keep the category-specific text without repeating it in the visible h2.
  private get seoTitle(): string {
    if (this.filter.type === 'category') {
      return $localize`:@@blog.seo.categoryTitle:Категория: ${this.currentCategoryLabel}`;
    }

    return this.page > 1
      ? $localize`:@@blog.seo.pageTitle:Блог - страница ${this.page}`
      : $localize`:@@blog.seo.title:Блог`;
  }

  private get currentCategory(): BlogCategory | undefined {
    if (this.filter.type !== 'category') {
      return undefined;
    }
    const categorySlug = this.filter.value;
    return this.categories.find((category) => category.slug === categorySlug);
  }

  private get currentCategoryLabel(): string {
    if (this.filter.type !== 'category') {
      return '';
    }
    return this.currentCategory?.label ?? this.filter.value;
  }

  get isSearching(): boolean {
    return this.searchQuery.trim().length > 0;
  }

  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  get showFeatured(): boolean {
    if (this.filter.type !== 'none' || this.page !== 1 || this.isSearching) {
      return false;
    }

    return this.posts.length > 0;
  }

  get featuredPost(): BlogPostSummary | undefined {
    return this.showFeatured ? this.posts[0] : undefined;
  }

  get restPosts(): BlogPostSummary[] {
    return this.showFeatured ? this.posts.slice(1) : this.posts;
  }

  private async applyDisplay(): Promise<void> {
    await this.ensureFullTextIndex();

    const searched = this.api.searchPosts(
      this.searchQuery,
      this.routeFilteredPosts,
      this.fullTextSearch ? (this.fullTextIndex ?? undefined) : undefined,
    );

    if (this.isSearching || this.filter.type !== 'none') {
      this.showSinglePage(searched);
      return;
    }

    this.showPaged(searched);
  }

  private async ensureFullTextIndex(): Promise<void> {
    if (!this.fullTextSearch || !this.isSearching || this.fullTextIndex) {
      return;
    }

    this.fullTextIndexLoading = true;
    this.cdr.markForCheck();
    try {
      this.fullTextIndex = await this.api.getFullTextIndex();
    } finally {
      this.fullTextIndexLoading = false;
      this.cdr.markForCheck();
    }
  }

  private showSinglePage(searched: BlogPostSummary[]): void {
    this.posts = searched;
    this.page = 1;
    this.totalPages = 1;
    this.cdr.markForCheck();
  }

  private showPaged(searched: BlogPostSummary[]): void {
    const result = this.api.getPage(this.pageParam, searched);
    this.posts = result.posts;
    this.page = result.page;
    this.totalPages = result.totalPages;
    this.cdr.markForCheck();
  }

  private handleRouteParams(params: ParamMap): void {
    this.pageParam = Number(params.get('page')) || 1;
    this.applyFilter(params.get('category'));

    this.searchQuery = '';
    this.categoriesExpanded = false;
    void this.applyDisplay();
    scrollToTop();

    const alternatePaths = this.currentCategory
      ? this.api.getCategoryAlternates(this.currentCategory.key)
      : undefined;
    this.updateLanguageAlternates(alternatePaths);
    this.updateSeo(alternatePaths);
  }

  private applyFilter(categorySlug: string | null): void {
    if (!categorySlug) {
      this.filter = { type: 'none' };
      this.routeFilteredPosts = this.api.getPosts();
      return;
    }

    this.filter = { type: 'category', value: categorySlug };
    this.routeFilteredPosts = this.api.getPostsByCategory(categorySlug);
  }

  private loadCategories(): void {
    const categoryCounts: Record<string, number> = {};
    for (const post of this.api.getPosts()) {
      categoryCounts[post.categoryKey] = (categoryCounts[post.categoryKey] ?? 0) + 1;
    }
    this.categoryCounts = categoryCounts;

    // Most-used first so the few pills that fit on one line are the most useful ones.
    // Array.sort is stable: ties keep the service's order (newest post first).
    this.categories = [...this.api.getCategories()].sort(
      (a, b) => (categoryCounts[b.key] ?? 0) - (categoryCounts[a.key] ?? 0),
    );
    this.visibleCategories = this.categories;
  }

  private loadFullTextPreference(): void {
    if (!this.isBrowser) {
      return;
    }
    this.fullTextSearch = localStorage.getItem(FULL_TEXT_SEARCH_KEY) === 'true';
  }

  private saveFullTextPreference(): void {
    if (!this.isBrowser) {
      return;
    }
    localStorage.setItem(FULL_TEXT_SEARCH_KEY, String(this.fullTextSearch));
  }

  private get path(): string {
    if (this.filter.type === 'category') {
      return `blog/category/${this.filter.value}`;
    }

    return this.page > 1 ? `blog/page/${this.page}` : 'blog';
  }

  private updateLanguageAlternates(alternatePaths: LocaleAlternates | undefined): void {
    if (!alternatePaths) {
      this.alternates.clear();
      return;
    }
    this.alternates.set(alternatePaths);
  }

  private updateSeo(alternatePaths: LocaleAlternates | undefined): void {
    this.seo.setPageMeta({
      title: this.seoTitle,
      socialTitle: $localize`:@@blog.seo.socialTitle:Блог: новини и статии от църквата`,
      description:
        this.filter.type === 'none'
          ? $localize`:@@blog.seo.description:Новини, статии и размишления за вярата, Библията и живота на църквата в Слатина.`
          : $localize`:@@blog.seo.categoryDescription:Публикации по темата „${this.currentCategoryLabel}“ в блога на църквата в Слатина.`,
      path: this.path,
      alternatePaths,
      type: 'website',
      image: getOgImage('blog'),
      keywords: [
        $localize`:@@blog.seo.keyword.blog:блог`,
        $localize`:@@blog.seo.keyword.news:църковни новини`,
        $localize`:@@blog.seo.keyword.faithArticles:статии за вярата`,
        $localize`:@@blog.seo.keyword.adventistChurchSofia:адвентна църква Слатина`,
      ],
    });
    this.seo.setJsonLd(null);
  }
}

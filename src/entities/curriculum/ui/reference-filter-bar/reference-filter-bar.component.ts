import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import {
    ARTICLE_KINDS,
    ARTICLE_KIND_LABEL_KEY,
    ARTICLE_KIND_PREFIX,
    ArticleKind,
    ModuleRef,
} from '@shared/api/contracts';
import { injectTranslate } from '@shared/i18n';
import { uniqueId } from '@shared/utils/lib/unique-id';

import { ReferenceFilter, ReferenceScope } from '../../model/reference-filter';

interface ScopeOption {
    scope: ReferenceScope;
    label: string;
}

/**
 * Панель фильтра справочника: область, поиск и типы статей. Dumb: состояние фильтра
 * хранит стор виджета, компонент только отдаёт новое значение через filterChange.
 */
@Component({
    selector: 'app-reference-filter-bar',
    imports: [TranslocoPipe],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './reference-filter-bar.component.html',
    styleUrl: './reference-filter-bar.component.scss',
})
export class ReferenceFilterBarComponent {
    readonly filter = input.required<ReferenceFilter>();
    /** Область, которая реально показана: при пустом уроке это «Модуль» */
    readonly shownScope = input.required<ReferenceScope>();
    readonly scopes = input.required<ReferenceScope[]>();
    readonly kindCounts = input.required<Record<ArticleKind, number>>();
    readonly lessonNumber = input<number | null>(null);
    readonly module = input<ModuleRef | null>(null);

    readonly filterChange = output<ReferenceFilter>();

    private readonly translate = injectTranslate();

    protected readonly searchId = uniqueId('reference-search');
    protected readonly kinds = ARTICLE_KINDS;
    protected readonly prefix = ARTICLE_KIND_PREFIX;
    protected readonly kindLabelKey = ARTICLE_KIND_LABEL_KEY;

    protected readonly scopeOptions = computed((): ScopeOption[] => {
        const lesson = this.lessonNumber();
        const module = this.module();
        const t = this.translate;
        const labels: Record<ReferenceScope, string> = {
            lesson:
                lesson === null
                    ? t('reference.filter.lesson')
                    : t('reference.filter.lessonNumber', { number: lesson }),
            module: module
                ? t('reference.filter.moduleNumber', { number: module.number })
                : t('reference.filter.module'),
            course: t('reference.filter.course'),
        };
        return this.scopes().map((scope) => ({ scope, label: labels[scope] }));
    });

    protected readonly hasActiveFilter = computed(() => {
        const { kinds, query } = this.filter();
        return kinds.length > 0 || query.trim().length > 0;
    });

    /** «filter-bar__kind filter-bar__kind--interview-task filter-bar__kind--active» */
    protected kindClass(kind: ArticleKind): string {
        const base = `filter-bar__kind filter-bar__kind--${kind.toLowerCase().replace('_', '-')}`;
        return this.isKindActive(kind) ? `${base} filter-bar__kind--active` : base;
    }

    protected isKindActive(kind: ArticleKind): boolean {
        return this.filter().kinds.includes(kind);
    }

    protected selectScope(scope: ReferenceScope): void {
        this.filterChange.emit({ ...this.filter(), scope });
    }

    protected toggleKind(kind: ArticleKind): void {
        const { kinds } = this.filter();
        this.filterChange.emit({
            ...this.filter(),
            kinds: kinds.includes(kind) ? kinds.filter((k) => k !== kind) : [...kinds, kind],
        });
    }

    protected onSearch(event: Event): void {
        this.filterChange.emit({
            ...this.filter(),
            query: (event.target as HTMLInputElement).value,
        });
    }

    protected reset(): void {
        this.filterChange.emit({ ...this.filter(), kinds: [], query: '' });
    }
}

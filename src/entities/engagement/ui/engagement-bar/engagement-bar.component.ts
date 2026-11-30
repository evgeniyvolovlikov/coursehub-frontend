import {
    ChangeDetectionStrategy,
    Component,
    effect,
    inject,
    input,
    output,
    untracked,
} from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { EngagementTarget } from '@shared/api/contracts';
import { LanguageStore } from '@shared/i18n';
import { IconComponent } from '@shared/ui/icon';

import { formatCompactCount } from '../../model/engagement-format';
import { EngagementStore } from '../../model/engagement.store';
import { LessonWatch } from '../../model/view-rule';
import { LikeButtonComponent } from '../like-button/like-button.component';
import { ViewsCounterComponent } from '../views-counter/views-counter.component';

/**
 * Панель под видео или статьёй: просмотры и «нравится». Свой EngagementStore на экземпляр.
 * Пользователь не из entities/user (соседние entities не импортируют друг друга), поэтому
 * вход приходит инпутом, а «нужно войти» уходит наружу событием authRequired.
 *
 * Просмотры засчитываются только вошедшим: статья — сразу при открытии (recordViewOnOpen),
 * урок — когда прогресс плеера (watch) набрал порог min(30 с, 25%). Админа отсекает сервер.
 */
@Component({
    selector: 'app-engagement-bar',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IconComponent, LikeButtonComponent, ViewsCounterComponent, TranslocoPipe],
    providers: [EngagementStore],
    template: `
        @if (store.summary(); as summary) {
            <div class="engagement-bar">
                <app-views-counter [count]="summary.viewsCount" />
                <app-like-button
                    [liked]="summary.likedByMe"
                    [count]="summary.likesCount"
                    [pending]="store.isLikePending()"
                    [disabledReason]="
                        likesDisabled() ? ('engagement.like.adminHint' | transloco) : null
                    "
                    (toggled)="onLike()"
                />
                @if (showComments()) {
                    <button
                        type="button"
                        class="engagement-bar__comments"
                        [attr.aria-label]="
                            'engagement.commentsAria' | transloco: { count: summary.commentsCount }
                        "
                        (click)="commentsClick.emit()"
                    >
                        <app-icon
                            name="comment"
                            size="s"
                        />
                        <span>{{ compact(summary.commentsCount) }}</span>
                    </button>
                }
                @if (store.error(); as message) {
                    <span
                        class="engagement-bar__error"
                        role="alert"
                        >{{ message }}</span
                    >
                }
            </div>
        }
    `,
    styleUrl: './engagement-bar.component.scss',
})
export class EngagementBarComponent {
    private readonly language = inject(LanguageStore);
    protected readonly store = inject(EngagementStore);

    readonly target = input.required<EngagementTarget>();
    readonly targetId = input.required<string>();
    readonly isAuthenticated = input<boolean>(false);
    /** Статья: засчитать просмотр, как только загрузились счётчики */
    readonly recordViewOnOpen = input<boolean>(false);
    /** Урок: прогресс плеера по текущему объекту; null — видео ещё не играло */
    readonly watch = input<LessonWatch | null>(null);
    /**
     * Админ не ставит отметки «нравится»: он исключён из статистики, сервер их не пишет.
     * Кнопка видна (число лайков нужно и ему), но неактивна — без «лайка», который тут же пропадёт
     */
    readonly likesDisabled = input<boolean>(false);
    /** Кнопка с числом комментариев (только у видеоурока) */
    readonly showComments = input<boolean>(false);
    /** Изменился — счётчики загружаются заново (например, после нового комментария) */
    readonly refreshToken = input<number>(0);

    /** Гость нажал «нравится» — родитель открывает окно входа */
    readonly authRequired = output<void>();
    /** Клик по числу комментариев — родитель прокручивает к блоку комментариев */
    readonly commentsClick = output<void>();

    constructor() {
        // Смена объекта или вход/выход (меняется likedByMe) — счётчики заново
        effect(() => {
            const target = this.target();
            const id = this.targetId();
            this.isAuthenticated();
            this.refreshToken();
            untracked(() => this.store.load(target, id));
        });

        // Стор сам проверяет, что счётчики загружены, просмотра нет и он не отправлялся
        effect(() => {
            const summary = this.store.summary();
            if (!summary || !this.isAuthenticated()) return;
            const watch = this.watch();
            const onOpen = this.recordViewOnOpen();
            untracked(() => {
                if (onOpen) this.store.recordArticleView();
                if (watch) this.store.reportLessonWatch(watch);
            });
        });
    }

    protected compact(count: number): string {
        return formatCompactCount(count, this.language.lang());
    }

    protected onLike(): void {
        if (this.isAuthenticated()) {
            this.store.toggleLike();
        } else {
            this.authRequired.emit();
        }
    }
}

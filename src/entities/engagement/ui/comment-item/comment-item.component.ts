import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    linkedSignal,
    output,
} from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LessonComment } from '@shared/api/contracts';
import { LanguageStore, injectTranslate } from '@shared/i18n';

import { formatCommentTime, replyMention } from '../../model/comment-feed';
import { CommentFormComponent, CommentSubmit } from '../comment-form/comment-form.component';
import { LikeButtonComponent } from '../like-button/like-button.component';

/**
 * Один комментарий или ответ. Dumb: кнопки — по permissions с сервера, действия уходят
 * наружу событиями. «Ответить» и «нравится» видны и гостю: родитель предложит войти.
 * Удалённый или скрытый — заглушка без текста и действий (кроме «Вернуть» у админа).
 */
@Component({
    selector: 'app-comment-item',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [LikeButtonComponent, CommentFormComponent, TranslocoPipe],
    template: `
        @let item = comment();
        <article
            class="comment-item"
            [attr.id]="'comment-' + item.id"
            [class.comment-item--reply]="item.parentId !== null"
            [class.comment-item--highlighted]="highlighted()"
            [attr.aria-busy]="busy() || null"
        >
            <div class="comment-item__main">
                <header class="comment-item__header">
                    <span class="comment-item__user">
                        @if (photoUrl(); as url) {
                            <img
                                class="comment-item__photo"
                                [src]="url"
                                alt=""
                                loading="lazy"
                                (error)="photoFailed.set(true)"
                            />
                        } @else {
                            <span
                                class="comment-item__photo comment-item__photo--initial"
                                aria-hidden="true"
                                >{{ initial() }}</span
                            >
                        }
                        <span class="comment-item__author">{{ authorName() }}</span>
                    </span>
                    <time
                        class="comment-item__time"
                        [attr.datetime]="item.createdAt"
                        >{{ time() }}</time
                    >
                    @if (item.editedAt) {
                        <span class="comment-item__meta">{{
                            'comments.item.edited' | transloco
                        }}</span>
                    }
                    @if (item.status === 'HIDDEN') {
                        <span class="comment-item__badge">{{
                            'comments.item.hidden' | transloco
                        }}</span>
                    }
                </header>

                @if (editing()) {
                    <app-comment-form
                        [submitLabel]="'comments.item.save' | transloco"
                        [initialValue]="item.body ?? ''"
                        [pending]="busy()"
                        [cancellable]="true"
                        (submitted)="editSubmitted.emit($event)"
                        (cancelled)="editCancelled.emit()"
                    />
                } @else if (item.body !== null) {
                    <p class="comment-item__body">
                        @if (mention(); as name) {
                            <span class="comment-item__mention">&#64;{{ name }}</span>
                        }
                        <span class="comment-item__text">{{ item.body }}</span>
                    </p>
                } @else {
                    <p class="comment-item__body comment-item__body--stub">
                        {{
                            (item.status === 'HIDDEN'
                                ? 'comments.item.hiddenStub'
                                : 'comments.item.deletedStub'
                            ) | transloco
                        }}
                    </p>
                }

                @if (!editing()) {
                    <div class="comment-item__actions">
                        @if (item.status === 'PUBLISHED') {
                            <app-like-button
                                [liked]="item.likedByMe"
                                [count]="item.likesCount"
                                [pending]="busy()"
                                (toggled)="likeToggled.emit()"
                            />
                            <button
                                type="button"
                                class="comment-item__action"
                                [disabled]="busy()"
                                (click)="replyRequested.emit()"
                            >
                                {{ 'comments.reply' | transloco }}
                            </button>
                        }
                        @if (item.permissions.canEdit) {
                            <button
                                type="button"
                                class="comment-item__action"
                                [disabled]="busy()"
                                (click)="editRequested.emit()"
                            >
                                {{ 'comments.item.edit' | transloco }}
                            </button>
                        }
                        @if (item.permissions.canDelete) {
                            <button
                                type="button"
                                class="comment-item__action comment-item__action--danger"
                                [disabled]="busy()"
                                (click)="removeRequested.emit()"
                            >
                                {{
                                    (item.permissions.canEdit
                                        ? 'comments.item.delete'
                                        : 'comments.item.hide'
                                    ) | transloco
                                }}
                            </button>
                        }
                        @if (item.permissions.canRestore) {
                            <button
                                type="button"
                                class="comment-item__action"
                                [disabled]="busy()"
                                (click)="restoreRequested.emit()"
                            >
                                {{ 'comments.item.restore' | transloco }}
                            </button>
                        }
                    </div>
                }
            </div>
        </article>
    `,
    styleUrl: './comment-item.component.scss',
})
export class CommentItemComponent {
    private readonly language = inject(LanguageStore);
    private readonly translate = injectTranslate();
    readonly comment = input.required<LessonComment>();
    /** Запрос по комментарию в полёте: кнопки неактивны */
    readonly busy = input<boolean>(false);
    readonly editing = input<boolean>(false);
    /** Переход из уведомления: комментарий ненадолго подсвечивается */
    readonly highlighted = input<boolean>(false);
    /** Для «5 мин назад»; родитель обновляет раз в минуту */
    readonly now = input<Date>(new Date());

    readonly likeToggled = output<void>();
    readonly replyRequested = output<void>();
    readonly editRequested = output<void>();
    readonly editSubmitted = output<CommentSubmit>();
    readonly editCancelled = output<void>();
    readonly removeRequested = output<void>();
    readonly restoreRequested = output<void>();

    protected readonly authorName = computed(
        () => this.comment().author?.username ?? this.translate('comments.deletedUser'),
    );
    /** Фото не загрузилось — первая буква имени; новый комментарий — новая попытка */
    protected readonly photoFailed = linkedSignal({
        source: () => this.comment().author?.avatarUrl,
        computation: () => false,
    });
    protected readonly photoUrl = computed(() =>
        this.photoFailed() ? null : (this.comment().author?.avatarUrl ?? null),
    );
    protected readonly initial = computed(() => this.authorName().charAt(0).toUpperCase());
    protected readonly mention = computed(() =>
        replyMention(this.comment(), this.translate('comments.deletedUserMention')),
    );
    protected readonly time = computed(() =>
        formatCommentTime(
            this.comment().createdAt,
            this.translate,
            this.language.lang(),
            this.now(),
        ),
    );
}

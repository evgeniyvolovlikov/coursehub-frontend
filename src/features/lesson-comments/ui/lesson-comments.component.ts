import {
    ChangeDetectionStrategy,
    Component,
    DOCUMENT,
    DestroyRef,
    Injector,
    afterNextRender,
    computed,
    effect,
    inject,
    input,
    output,
    signal,
    untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TranslocoPipe } from '@jsverse/transloco';
import { Observable, interval, timer } from 'rxjs';

import {
    CommentFeedStore,
    CommentFormComponent,
    CommentItemComponent,
    CommentSubmit,
    findComment,
} from '@entities/engagement';
import { UserStore } from '@entities/user';

import { getErrorMessage } from '@shared/api/api-error';
import { CommentThread, LessonComment } from '@shared/api/contracts';
import { injectTranslate } from '@shared/i18n';
import { ConfirmService } from '@shared/services/confirm.service';
import { ButtonComponent } from '@shared/ui/button';
import { ToastStore } from '@shared/ui/toast';

/** «5 мин назад» пересчитывается раз в минуту */
const CLOCK_TICK_MS = 60_000;
/** Сколько держится подсветка комментария из уведомления (совпадает с анимацией) */
const HIGHLIGHT_MS = 2500;

/**
 * Прокрутить к комментарию (переход из уведомления). token — новый на каждый клик:
 * повторный клик по тому же уведомлению снова прокрутит и подсветит.
 */
export interface LessonCommentFocus {
    commentId: string;
    token: number;
}

/**
 * Фича «Комментарии под уроком»: лента, новый комментарий, ответы в один уровень, правка,
 * удаление (автор), скрытие и возврат (админ), лайки. Читают все; гостю на любое действие
 * предлагается войти. Права на кнопки приходят с сервера (permissions).
 *
 * focus — прокрутить к комментарию и подсветить его; если его нет в загруженной ленте
 * (ответ глубоко в ветке, корень на другой странице), ветка догружается с сервера.
 *
 * commentsChanged — число комментариев урока изменилось: родитель обновляет счётчик
 * в панели вовлечённости (его ведёт триггер БД, клиент не досчитывает).
 */
@Component({
    selector: 'app-lesson-comments',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CommentFormComponent, CommentItemComponent, ButtonComponent, TranslocoPipe],
    providers: [CommentFeedStore],
    templateUrl: './lesson-comments.component.html',
    styleUrl: './lesson-comments.component.scss',
})
export class LessonCommentsComponent {
    private readonly translate = injectTranslate();
    protected readonly store = inject(CommentFeedStore);
    private readonly userStore = inject(UserStore);
    private readonly toastStore = inject(ToastStore);
    private readonly confirmService = inject(ConfirmService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);
    private readonly document = inject(DOCUMENT);

    readonly lessonId = input.required<string>();
    readonly focus = input<LessonCommentFocus | null>(null);

    readonly commentsChanged = output<void>();

    protected readonly isAuthenticated = this.userStore.isAuthenticated;
    protected readonly now = signal(new Date());
    protected readonly isCreating = signal(false);

    /** Кому отвечаем (комментарий или ответ); форма — под веткой его корня */
    protected readonly replyTargetId = signal<string | null>(null);
    protected readonly editingId = signal<string | null>(null);
    protected readonly highlightedId = signal<string | null>(null);
    /** Последний обработанный focus.token: перезагрузка ленты не прокручивает повторно */
    private handledFocusToken: number | null = null;

    protected readonly replyTarget = computed(() => {
        const id = this.replyTargetId();
        return id ? findComment(this.store.threads(), id) : null;
    });
    protected readonly replyThreadId = computed(() => {
        const target = this.replyTarget();
        return target ? (target.parentId ?? target.id) : null;
    });
    protected readonly replyPlaceholder = computed(() => {
        const name = this.replyTarget()?.author?.username;
        return name
            ? this.translate('comments.replyTo', { name })
            : this.translate('comments.replyPlaceholder');
    });

    constructor() {
        // Вход/выход меняет права и likedByMe — лента загружается заново
        effect(() => {
            const lessonId = this.lessonId();
            this.isAuthenticated();
            untracked(() => {
                this.replyTargetId.set(null);
                this.editingId.set(null);
                this.store.load(lessonId);
            });
        });

        // Фокус — после загрузки ленты: только тогда понятно, есть ли комментарий на странице
        effect(() => {
            const focus = this.focus();
            if (!focus || !this.store.isLoaded()) return;
            untracked(() => this.applyFocus(focus));
        });

        afterNextRender(() => {
            interval(CLOCK_TICK_MS)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe(() => this.now.set(new Date()));
        });
    }

    /** Ответов ещё не показано — для подписи «Показать ещё ответы (N)» */
    protected hiddenReplies(thread: CommentThread): number {
        const shown = thread.replies.filter((reply) => reply.status === 'PUBLISHED').length;
        return Math.max(0, thread.repliesCount - shown);
    }

    protected openAuth(): void {
        this.userStore.openAuthModal();
    }

    protected create(event: CommentSubmit): void {
        const request$ = this.store.create(event.body);
        if (!request$) return;
        this.isCreating.set(true);
        this.run(
            request$,
            this.translate('comments.errors.send'),
            () => {
                this.isCreating.set(false);
                event.reset();
                this.commentsChanged.emit();
            },
            () => this.isCreating.set(false),
        );
    }

    protected startReply(comment: LessonComment): void {
        if (!this.requireAuth()) return;
        this.editingId.set(null);
        this.replyTargetId.set(comment.id);
    }

    protected cancelReply(): void {
        this.replyTargetId.set(null);
    }

    protected reply(event: CommentSubmit): void {
        const targetId = this.replyTargetId();
        if (!targetId) return;
        this.run(
            this.store.reply(targetId, event.body),
            this.translate('comments.errors.reply'),
            () => {
                event.reset();
                this.replyTargetId.set(null);
                this.commentsChanged.emit();
            },
        );
    }

    protected startEdit(comment: LessonComment): void {
        this.replyTargetId.set(null);
        this.editingId.set(comment.id);
    }

    protected cancelEdit(): void {
        this.editingId.set(null);
    }

    protected saveEdit(comment: LessonComment, event: CommentSubmit): void {
        this.run(
            this.store.edit(comment.id, event.body),
            this.translate('comments.errors.save'),
            () => {
                event.reset();
                this.editingId.set(null);
            },
        );
    }

    protected async remove(comment: LessonComment): Promise<void> {
        const isOwn = comment.permissions.canEdit;
        const confirmed = await this.confirmService.confirm(
            isOwn
                ? {
                      title: this.translate('comments.confirmDelete.title'),
                      message: this.translate('comments.confirmDelete.message'),
                      confirmLabel: this.translate('comments.confirmDelete.confirm'),
                      tone: 'danger',
                  }
                : {
                      title: this.translate('comments.confirmHide.title'),
                      message: this.translate('comments.confirmHide.message'),
                      confirmLabel: this.translate('comments.confirmHide.confirm'),
                      tone: 'danger',
                  },
        );
        if (!confirmed) return;

        this.run(this.store.remove(comment.id), this.translate('comments.errors.delete'), () => {
            if (this.replyTargetId() === comment.id) this.replyTargetId.set(null);
            this.toastStore.success(
                this.translate(isOwn ? 'comments.toast.deleted' : 'comments.toast.hidden'),
            );
            this.commentsChanged.emit();
        });
    }

    protected restore(comment: LessonComment): void {
        this.run(this.store.restore(comment.id), this.translate('comments.errors.restore'), () => {
            this.toastStore.success(this.translate('comments.toast.restored'));
            this.commentsChanged.emit();
        });
    }

    protected toggleLike(comment: LessonComment): void {
        if (!this.requireAuth()) return;
        const request$ = this.store.toggleLike(comment.id);
        if (request$) this.run(request$, this.translate('engagement.errors.like'));
    }

    protected loadReplies(thread: CommentThread): void {
        const request$ = this.store.loadReplies(thread.id);
        if (request$) this.run(request$, this.translate('comments.errors.loadReplies'));
    }

    private applyFocus(focus: LessonCommentFocus): void {
        if (this.handledFocusToken === focus.token) return;
        this.handledFocusToken = focus.token;

        if (findComment(this.store.threads(), focus.commentId)) {
            this.highlight(focus.commentId);
            return;
        }
        this.run(
            this.store.loadThread(focus.commentId),
            this.translate('comments.errors.notFound'),
            () => this.highlight(focus.commentId),
        );
    }

    /** Прокрутка — после отрисовки: ответ мог только что появиться в ленте */
    private highlight(commentId: string): void {
        this.highlightedId.set(commentId);
        afterNextRender(
            () =>
                this.document
                    .getElementById(`comment-${commentId}`)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
            { injector: this.injector },
        );
        timer(HIGHLIGHT_MS)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                if (this.highlightedId() === commentId) this.highlightedId.set(null);
            });
    }

    private requireAuth(): boolean {
        if (this.isAuthenticated()) return true;
        this.openAuth();
        return false;
    }

    private run<T>(
        request$: Observable<T>,
        fallback: string,
        onSuccess?: () => void,
        onError?: () => void,
    ): void {
        request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: () => onSuccess?.(),
            error: (err: unknown) => {
                onError?.();
                this.toastStore.error(getErrorMessage(err, fallback));
            },
        });
    }
}

import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    computed,
    effect,
    inject,
    input,
    signal,
    untracked,
    viewChild,
} from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LessonCommentFocus, LessonCommentsComponent } from '@features/lesson-comments';
import { MarkLessonWatchedComponent } from '@features/mark-lesson-watched';

import { EngagementBarComponent, LessonWatch } from '@entities/engagement';
import {
    LessonBlockTextComponent,
    LessonHeaderComponent,
    LessonNavigationControlsComponent,
} from '@entities/lesson';
import { UserStore } from '@entities/user';

import { injectDemoMode } from '@shared/config/environment.config';
import { FEATURES } from '@shared/config/features.config';
import { AnalyticsService } from '@shared/lib/analytics';
import { ContentPlaceholderComponent } from '@shared/ui/content-placeholder';
import { VideoPlayerComponent, VideoProgress, VideoWatchProgress } from '@shared/ui/video-player';

import { LessonContentStore } from '../model/lesson-content.store';
import { LessonPlaybackSync } from '../model/lesson-playback.sync';

/**
 * Smart-виджет: решает «войти или переключить», фича/entity-компоненты — dumb.
 * Прогресс плеера передаётся в панель вовлечённости вместе с длительностью из курса:
 * панель сама засчитает просмотр по порогу min(30 с, 25%).
 * Комментарии — под уроком; число в панели ведёт к ним и обновляется после изменений ленты.
 * commentFocus (из уведомления) уходит в ленту, только когда открыт урок этого комментария.
 * Позиция видео вошедшего пользователя синхронизируется с сервером (LessonPlaybackSync).
 */
@Component({
    selector: 'app-course-lesson-content',
    standalone: true,
    imports: [
        LessonHeaderComponent,
        VideoPlayerComponent,
        ContentPlaceholderComponent,
        MarkLessonWatchedComponent,
        LessonNavigationControlsComponent,
        LessonBlockTextComponent,
        EngagementBarComponent,
        LessonCommentsComponent,
        TranslocoPipe,
    ],
    templateUrl: './course-lesson-content.component.html',
    styleUrl: './course-lesson-content.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [LessonPlaybackSync],
})
export class CourseLessonContentComponent {
    protected readonly demoMode = injectDemoMode();
    protected readonly store = inject(LessonContentStore);
    /** «Продолжить с места»: серверная позиция для плеера и её сохранение */
    protected readonly playback = inject(LessonPlaybackSync);
    private readonly userStore = inject(UserStore);
    private readonly analytics = inject(AnalyticsService);
    /** VIDEO_START — один раз на урок за открытие страницы */
    private readonly startedLessons = new Set<string>();

    /** Комментарий из уведомления вместе с его уроком (страница курса берёт из адреса) */
    readonly commentFocus = input<(LessonCommentFocus & { lessonId: string }) | null>(null);

    protected readonly isAuthenticated = this.userStore.isAuthenticated;
    /** Комментарии выключены на старте: ни счётчика в панели, ни ленты под уроком */
    protected readonly features = FEATURES;
    /** Админ исключён из статистики: «нравится» у него неактивно */
    protected readonly isAdmin = this.userStore.isAdmin;

    protected readonly lessonCommentFocus = computed((): LessonCommentFocus | null => {
        const focus = this.commentFocus();
        const lesson = this.store.activeSkeleton();
        return focus && lesson?.id === focus.lessonId
            ? { commentId: focus.commentId, token: focus.token }
            : null;
    });

    /** Растёт после изменений ленты комментариев: панель перечитывает счётчики */
    protected readonly engagementRefresh = signal(0);

    private readonly commentsRef = viewChild<ElementRef<HTMLElement>>('comments');

    /** Прогресс помечен уроком: после перехода к следующему уроку старый не засчитается */
    private readonly watchState = signal<{ lessonId: string; progress: VideoWatchProgress } | null>(
        null,
    );

    protected readonly lessonWatch = computed((): LessonWatch | null => {
        const lesson = this.store.activeSkeleton();
        const state = this.watchState();
        if (!lesson || state?.lessonId !== lesson.id) return null;
        return { ...state.progress, storedDurationSeconds: lesson.durationSeconds };
    });

    constructor() {
        // Открытие урока — для воронки «посетил → открыл урок → смотрел → досмотрел»
        effect(() => {
            const lessonId = this.store.activeSkeleton()?.id;
            if (lessonId) untracked(() => this.analytics.track('LESSON_OPEN', { lessonId }));
        });
    }

    /** Точка плеера раз в 5 с: позиция на сервер и «начал смотреть» в аналитику */
    protected onVideoProgress(lessonId: string, progress: VideoProgress): void {
        if (!this.startedLessons.has(lessonId)) {
            this.startedLessons.add(lessonId);
            this.analytics.track('VIDEO_START', { lessonId });
        }
        this.playback.onProgress(lessonId, progress);
    }

    protected onVideoEnded(lessonId: string): void {
        this.analytics.track('VIDEO_COMPLETE', { lessonId });
        this.playback.onEnded(lessonId);
    }

    protected onCommentsChanged(): void {
        this.engagementRefresh.update((value) => value + 1);
    }

    protected scrollToComments(): void {
        this.commentsRef()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    protected onWatchProgress(lessonId: string, progress: VideoWatchProgress): void {
        this.watchState.set({ lessonId, progress });
    }

    protected openAuth(): void {
        this.userStore.openAuthModal();
    }

    protected handleWatchedToggle(): void {
        if (this.userStore.isAuthenticated()) {
            this.store.toggleCompleted();
        } else {
            this.userStore.openAuthModal();
        }
    }
}

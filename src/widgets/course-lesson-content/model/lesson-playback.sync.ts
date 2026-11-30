import {
    DOCUMENT,
    DestroyRef,
    Injectable,
    computed,
    effect,
    inject,
    signal,
    untracked,
} from '@angular/core';

import { CourseDataStore } from '@entities/course';
import { PlaybackApiService, PlaybackSample, PlaybackSaver } from '@entities/playback';
import { UserStore } from '@entities/user';

import { createLatestRequest } from '@shared/api/request-state';
import { VideoProgress } from '@shared/ui/video-player';

/**
 * «Продолжить с места» для вошедшего пользователя: серверная позиция активного урока
 * (для плеера) и сохранение позиции обратно. Гость работает как раньше — только
 * localStorage плеера. Провайдится на виджете урока.
 *
 * Когда сохраняем:
 *  - во время просмотра — не чаще раза в 15 с (PlaybackSaver);
 *  - на паузе и в конце ролика — сразу;
 *  - при смене урока, уходе со страницы или скрытии вкладки — досылаем последнюю точку
 *    (при уходе — fetch keepalive, иначе запрос оборвётся вместе со страницей).
 */
@Injectable()
export class LessonPlaybackSync {
    private readonly api = inject(PlaybackApiService);
    private readonly dataStore = inject(CourseDataStore);
    private readonly userStore = inject(UserStore);
    private readonly document = inject(DOCUMENT);

    private readonly positionRequest = createLatestRequest();
    private readonly positionState = signal<{
        lessonId: string;
        resumeSeconds: number | null;
    } | null>(null);
    /** Последняя длительность, чтобы на (ended) отправить «досмотрено до конца» */
    private lastDuration: { lessonId: string; seconds: number } | null = null;

    private readonly saver = new PlaybackSaver((sample, keepalive) => this.send(sample, keepalive));

    /**
     * Для плеера: undefined — гость или ответ ещё не пришёл (плеер берёт localStorage),
     * null — с начала, число — с этой секунды.
     */
    readonly serverResume = computed((): number | null | undefined => {
        const state = this.positionState();
        const lessonId = this.dataStore.activeLessonId();
        return state && state.lessonId === lessonId ? state.resumeSeconds : undefined;
    });

    constructor() {
        effect(() => {
            const lessonId = this.dataStore.activeLessonId();
            const authenticated = this.userStore.isAuthenticated();
            untracked(() => {
                // Позиция прошлого урока уходит до запроса нового
                this.saver.flush(false);
                this.loadPosition(lessonId, authenticated);
            });
        });

        const view = this.document.defaultView;
        const onPageHide = (): void => this.saver.flush(true);
        const onVisibility = (): void => {
            if (this.document.visibilityState === 'hidden') this.saver.flush(true);
        };
        view?.addEventListener('pagehide', onPageHide);
        this.document.addEventListener('visibilitychange', onVisibility);

        inject(DestroyRef).onDestroy(() => {
            view?.removeEventListener('pagehide', onPageHide);
            this.document.removeEventListener('visibilitychange', onVisibility);
            this.saver.flush(true);
        });
    }

    onProgress(lessonId: string, progress: VideoProgress): void {
        if (!this.userStore.isAuthenticated()) return;
        this.lastDuration = { lessonId, seconds: progress.duration };
        this.saver.report(
            {
                lessonId,
                positionSeconds: progress.currentTime,
                durationSeconds: progress.duration,
            },
            progress.paused,
        );
    }

    /** Досмотрено: позиция = длительность, сервер поймёт «следующий урок» */
    onEnded(lessonId: string): void {
        if (!this.userStore.isAuthenticated()) return;
        const duration =
            this.lastDuration?.lessonId === lessonId ? this.lastDuration.seconds : null;
        if (duration === null) return;
        this.saver.report({ lessonId, positionSeconds: duration, durationSeconds: duration }, true);
        this.positionState.set({ lessonId, resumeSeconds: null });
    }

    private loadPosition(lessonId: string | null, authenticated: boolean): void {
        if (!lessonId || !authenticated) {
            this.positionRequest.cancel();
            this.positionState.set(null);
            return;
        }
        this.positionRequest.run(this.api.position(lessonId), {
            next: (position) =>
                this.positionState.set({ lessonId, resumeSeconds: position.resumeSeconds }),
            // Позиция — удобство: без неё плеер продолжит из localStorage
            error: () => this.positionState.set(null),
        });
    }

    private send(sample: PlaybackSample, keepalive: boolean): void {
        this.api
            .savePosition(
                sample.lessonId,
                {
                    positionSeconds: sample.positionSeconds,
                    durationSeconds: sample.durationSeconds,
                },
                keepalive,
            )
            .subscribe({
                // Не сохранилось — не беда: следующая точка через 15 с, плюс localStorage
                error: () => undefined,
            });
    }
}

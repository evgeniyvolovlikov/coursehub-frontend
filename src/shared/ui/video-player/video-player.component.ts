import {
    ChangeDetectionStrategy,
    Component,
    DOCUMENT,
    DestroyRef,
    ElementRef,
    afterNextRender,
    computed,
    effect,
    inject,
    input,
    output,
    signal,
    untracked,
    viewChild,
} from '@angular/core';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { LanguageStore } from '../../../shared/i18n';
import { clearPosition, readPosition, resumeTimeFor, writePosition } from './resume-position';
import { VIDEO_JS_LOADER, type VideoJsRuntime } from './video-player.loader';
import { mediaTypeOf, toSafeMediaUrl } from './video-source';
import { type VideoWatchProgress, WatchTimeTracker } from './watch-time-tracker';

/** Экземпляр плеера; плагин качества регистрирует метод в рантайме */
type Player = ReturnType<VideoJsRuntime['videojs']> & {
    hlsQualitySelector?: (options: { displayCurrentQuality: boolean }) => void;
};

export interface VideoProgress {
    readonly currentTime: number;
    readonly duration: number;
    /** 0–100, целое */
    readonly percent: number;
    /** Точка снята на паузе: потребителю стоит сохранить её сразу, без троттлинга */
    readonly paused: boolean;
}

/** Скорости из обещания лендинга «от 0,5× до 2×» */
const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
/** Как часто сохранять позицию и отдавать (progress) — не на каждый timeupdate (~4 раза в секунду) */
const PROGRESS_INTERVAL_SECONDS = 5;
/** События, после которых следующий timeupdate начинает новый отрезок просмотра */
const SEGMENT_BREAK_EVENTS = ['seeking', 'pause', 'ended', 'waiting'] as const;

/**
 * Видеоплеер урока на video.js.
 *
 * Почему так устроено:
 *   - video.js получает пустой контейнер (#mount), а <video> создаётся в коде.
 *     БЫЛО: video.js забирал <video> из шаблона и оборачивал его своим div — Angular продолжал
 *     биндить [hidden] на внутренний <video>, и пустой плеер с кнопкой Play оставался на экране;
 *   - библиотека, плагины, словари и CSS грузятся лениво (VIDEO_JS_LOADER) и только в браузере;
 *   - src, poster, controls и язык синхронизируются отдельными effect:
 *     БЫЛО: src и poster в одном effect — смена постера перезапускала видео;
 *   - инкапсуляция стилей обычная: тема video.js — отдельный глобальный бандл styles/video-player.scss.
 *     БЫЛО: ViewEncapsulation.None — :host не работал, .video-player утекал глобально.
 *
 * Компонент не знает про уроки и API: позицию хранит по resumeKey, наружу отдаёт (progress) и (ended).
 * serverResume — позиция с сервера (вошедший пользователь, «продолжить на другом устройстве»):
 * если известна, важнее localStorage; если пришла позже метаданных — применяется, пока
 * пользователь не начал смотреть.
 *
 * (watchProgress) — сколько видео реально проиграно (WatchTimeTracker): без перемотки, пауз
 * и прыжка на сохранённую позицию. Для засчитывания просмотра по порогу min(30 с, 25%);
 * сам порог плееру неизвестен — решает потребитель. Отличие от (progress): там позиция
 * в ролике, здесь — накопленное время просмотра.
 */
@Component({
    selector: 'app-video-player',
    standalone: true,
    imports: [TranslocoPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="video-player">
            <!-- Узел принадлежит video.js: Angular ничего в нём не рендерит и не биндит -->
            <div
                #mount
                class="video-player__mount"
                [hidden]="!showPlayer()"
            ></div>

            @if (loadError()) {
                <p
                    class="video-player__message"
                    role="alert"
                >
                    {{ 'videoPlayer.loadError' | transloco }}
                </p>
            } @else if (!safeSrc()) {
                <p class="video-player__message">
                    {{ (src() ? 'videoPlayer.invalidSource' : 'videoPlayer.noSource') | transloco }}
                </p>
            }
        </div>
    `,
    styleUrl: './video-player.component.scss',
})
export class VideoPlayerComponent {
    private readonly document = inject(DOCUMENT);
    private readonly loadRuntime = inject(VIDEO_JS_LOADER);
    private readonly transloco = inject(TranslocoService);
    private readonly lang = inject(LanguageStore).lang;
    private readonly mountRef = viewChild.required<ElementRef<HTMLDivElement>>('mount');

    readonly src = input<string | null>(null);
    readonly poster = input<string | null>(null);
    readonly controls = input<boolean>(true);
    /**
     * Название урока для скринридера: «Видеоурок «…»».
     * Не `title`: одноимённый атрибут остался бы на хосте и дал бы браузерную подсказку
     */
    readonly videoTitle = input<string | null>(null);
    /** Ключ для сохранения позиции (id урока). null — позиция не сохраняется */
    readonly resumeKey = input<string | null>(null);
    /**
     * С какой секунды продолжить по данным сервера для урока resumeKey:
     * undefined — сервер не спрашивали (гость) или ответ ещё не пришёл → localStorage;
     * null — сервер говорит «сначала» (не начат или досмотрен).
     */
    readonly serverResume = input<number | null | undefined>(undefined);

    /** Раз в несколько секунд и на паузе: для серверного прогресса или аналитики */
    // eslint-disable-next-line @angular-eslint/no-output-native
    readonly progress = output<VideoProgress>();
    /** Видео досмотрено до конца */
    // eslint-disable-next-line @angular-eslint/no-output-native
    readonly ended = output<void>();
    /** Каждую целую секунду просмотра и при загрузке метаданных; новый src — счёт с нуля */
    readonly watchProgress = output<VideoWatchProgress>();

    /**
     * База для относительных ссылок на видео. БЫЛО: document.baseURI прямо в computed —
     * в SSR его нет (domino бросает NotYetImplemented), ошибка уходила в GlobalErrorHandler,
     * и сервер отдавал страницу с тостом «Что-то пошло не так», который исчезал после загрузки.
     * На сервере адрес страницы — document.location (его задаёт platform-server по запросу).
     */
    private readonly baseUri = ((): string => {
        try {
            return this.document.baseURI;
        } catch {
            return this.document.location?.href ?? '';
        }
    })();

    protected readonly safeSrc = computed(() => toSafeMediaUrl(this.src(), this.baseUri));
    private readonly safePoster = computed(() => toSafeMediaUrl(this.poster(), this.baseUri));

    protected readonly loadError = signal(false);
    protected readonly showPlayer = computed(() => this.safeSrc() !== null && !this.loadError());

    private readonly player = signal<Player | null>(null);
    private runtime: VideoJsRuntime | null = null;
    private loadedSrc: string | null = null;
    /**
     * Ключ урока, к которому относится ТЕКУЩЕЕ загруженное видео.
     * resumeKey меняется вместе с src, а video.js может прислать pause/timeupdate старого видео
     * уже после смены входов — без этого позиция прошлого урока записалась бы под ключом нового.
     */
    private activeKey: string | null = null;
    private lastReportedAt = 0;
    /** Текущее видео уже запускали: запоздавшая серверная позиция его не перематывает */
    private hasStartedPlayback = false;
    private readonly watchTracker = new WatchTimeTracker();
    /** Целых секунд в последнем (watchProgress): событие не чаще раза в секунду */
    private lastWatchSecond = -1;
    private destroyed = false;

    private readonly storage = ((): Storage | null => {
        try {
            return this.document.defaultView?.localStorage ?? null;
        } catch {
            return null;
        }
    })();

    constructor() {
        afterNextRender(() => void this.createPlayer());

        // Источник: перезагружаем только при реальной смене URL
        effect(() => {
            const player = this.player();
            const src = this.safeSrc();
            if (!player || src === this.loadedSrc) return;

            // Позиция уходящего видео — под его собственным ключом, до переключения
            this.savePosition(player);
            this.activeKey = null;
            this.loadedSrc = src;
            this.lastReportedAt = 0;
            this.hasStartedPlayback = false;
            this.resetWatchTime();
            if (!src) {
                player.reset();
                return;
            }

            const type = mediaTypeOf(src);
            player.src(type ? { src, type } : { src });
            untracked(() => this.restorePosition(player, src));
        });

        // Ответ сервера пришёл после загрузки метаданных — догоняем, если ещё не начали смотреть
        effect(() => {
            const player = this.player();
            const server = this.serverResume();
            if (!player || server === undefined || server === null) return;
            untracked(() => this.applyLateResume(player, server));
        });

        effect(() => {
            this.player()?.poster(this.safePoster() ?? '');
        });

        effect(() => {
            this.player()?.controls(this.controls());
        });

        // Язык интерфейса плеера и доступное имя следуют за LanguageStore
        effect(() => {
            const player = this.player();
            const lang = this.lang();
            const runtime = this.runtime;
            if (!player || !runtime) return;

            runtime
                .loadLanguage(lang)
                .then((code) => {
                    if (!this.destroyed) player.language(code);
                })
                .catch(() => {
                    /* словарь не загрузился — интерфейс плеера останется на английском */
                });
        });

        effect(() => {
            const player = this.player();
            const title = this.videoTitle();
            this.lang();
            if (!player) return;

            const label = title
                ? this.transloco.translate('videoPlayer.label', { title })
                : this.transloco.translate('videoPlayer.labelUntitled');
            player.el().setAttribute('aria-label', label);
        });

        inject(DestroyRef).onDestroy(() => {
            this.destroyed = true;
            const player = this.player();
            if (player) this.savePosition(player);
            player?.dispose();
        });
    }

    private async createPlayer(): Promise<void> {
        let runtime: VideoJsRuntime;
        let language: string;
        try {
            runtime = await this.loadRuntime();
            language = await runtime.loadLanguage(untracked(this.lang)).catch(() => 'en');
        } catch {
            if (!this.destroyed) this.loadError.set(true);
            return;
        }
        if (this.destroyed) return;

        const video = this.document.createElement('video');
        video.className = 'video-js vjs-big-play-centered';
        video.setAttribute('playsinline', '');
        video.setAttribute('preload', 'metadata');
        this.mountRef().nativeElement.append(video);

        const player = runtime.videojs(video, {
            controls: untracked(this.controls),
            preload: 'metadata',
            playsinline: true,
            fluid: true,
            aspectRatio: '16:9',
            playbackRates: PLAYBACK_RATES,
            language,
            userActions: { hotkeys: true },
        }) as Player;
        player.hlsQualitySelector?.({ displayCurrentQuality: true });

        player.on('timeupdate', () => {
            this.trackWatchTime(player);
            this.handleTimeUpdate(player);
        });
        player.on('loadedmetadata', () => {
            this.watchTracker.setDuration(player.duration() ?? Number.NaN);
            this.emitWatchProgress(true);
        });
        // Перемотка (в том числе прыжок на сохранённую позицию) и пауза рвут отрезок
        for (const event of SEGMENT_BREAK_EVENTS) {
            player.on(event, () => this.watchTracker.breakSegment());
        }
        player.on('play', () => {
            this.hasStartedPlayback = true;
        });
        player.on('pause', () => {
            this.savePosition(player);
            this.reportProgress(player, true);
        });
        player.on('ended', () => {
            if (this.activeKey) clearPosition(this.storage, this.activeKey);
            this.ended.emit();
        });

        this.runtime = runtime;
        this.player.set(player);
    }

    private handleTimeUpdate(player: Player): void {
        const time = player.currentTime() ?? 0;
        if (Math.abs(time - this.lastReportedAt) < PROGRESS_INTERVAL_SECONDS) return;
        this.lastReportedAt = time;
        this.savePosition(player);
        this.reportProgress(player);
    }

    private trackWatchTime(player: Player): void {
        if (player.paused() || player.seeking()) return;
        this.watchTracker.tick(player.currentTime() ?? Number.NaN);
        this.emitWatchProgress(false);
    }

    private resetWatchTime(): void {
        this.watchTracker.reset();
        this.lastWatchSecond = -1;
    }

    private emitWatchProgress(force: boolean): void {
        const progress = this.watchTracker.progress;
        const second = Math.floor(progress.watchedSeconds);
        if (!force && second === this.lastWatchSecond) return;
        this.lastWatchSecond = second;
        this.watchProgress.emit(progress);
    }

    private reportProgress(player: Player, paused = false): void {
        const duration = player.duration() ?? 0;
        if (!Number.isFinite(duration) || duration <= 0) return;
        const currentTime = player.currentTime() ?? 0;
        this.progress.emit({
            currentTime,
            duration,
            percent: Math.min(100, Math.round((currentTime / duration) * 100)),
            paused,
        });
    }

    private savePosition(player: Player): void {
        const key = this.activeKey;
        const time = player.currentTime() ?? 0;
        if (key && time > 0) writePosition(this.storage, key, time);
    }

    /**
     * После загрузки метаданных длительность известна — тогда и решаем, продолжать ли.
     * Только с этого момента позиция пишется под ключом нового урока (activeKey).
     */
    private restorePosition(player: Player, src: string): void {
        const key = this.resumeKey();
        if (!key) return;
        player.one('loadedmetadata', () => {
            // Ответ от видео, которое уже успели переключить, — игнорируем
            if (this.destroyed || this.loadedSrc !== src) return;
            const server = this.serverResume();
            const saved = server === undefined ? readPosition(this.storage, key) : server;
            const time = resumeTimeFor(saved, player.duration() ?? 0);
            if (time !== null) player.currentTime(time);
            this.activeKey = key;
        });
    }

    /**
     * Метаданные уже загружены (activeKey совпал с уроком), а пользователь ещё не начал
     * смотреть — перематываем на серверную позицию. Если уже смотрит — не мешаем.
     */
    private applyLateResume(player: Player, server: number): void {
        const key = this.resumeKey();
        if (!key || this.activeKey !== key) return;
        if (this.hasStartedPlayback || !player.paused()) return;
        const time = resumeTimeFor(server, player.duration() ?? 0);
        if (time !== null) player.currentTime(time);
    }
}

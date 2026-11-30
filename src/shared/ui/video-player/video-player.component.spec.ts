import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { VideoPlayerComponent } from './video-player.component';
import { VIDEO_JS_LOADER, type VideoJsRuntime } from './video-player.loader';

const HLS_URL = 'https://cdn.example.com/lessons/28/index.m3u8';
const MP4_URL = 'https://cdn.example.com/lessons/29/video.mp4';
const POSITION_KEY = 'ngalg.video-position.lesson-28';

/** Минимальный фейк плеера video.js: методы — шпионы, события — ручной emit */
class FakePlayer {
    private readonly handlers = new Map<string, Set<() => void>>();
    private readonly element = document.createElement('div');
    private time = 0;
    private durationValue = 0;

    readonly src = vi.fn();
    readonly reset = vi.fn();
    readonly poster = vi.fn();
    readonly controls = vi.fn();
    readonly language = vi.fn();
    readonly dispose = vi.fn();
    readonly hlsQualitySelector = vi.fn();
    readonly currentTime = vi.fn((value?: number) => {
        if (value !== undefined) this.time = value;
        return this.time;
    });
    readonly duration = vi.fn(() => this.durationValue);
    readonly paused = vi.fn(() => false);
    readonly seeking = vi.fn(() => false);

    readonly el = (): HTMLElement => this.element;
    readonly on = (event: string, handler: () => void): void => this.subscribe(event, handler);
    readonly one = (event: string, handler: () => void): void => {
        const once = (): void => {
            this.handlers.get(event)?.delete(once);
            handler();
        };
        this.subscribe(event, once);
    };

    emit(event: string): void {
        for (const handler of [...(this.handlers.get(event) ?? [])]) handler();
    }

    setTime(value: number): void {
        this.time = value;
    }

    setDuration(value: number): void {
        this.durationValue = value;
    }

    private subscribe(event: string, handler: () => void): void {
        if (!this.handlers.has(event)) this.handlers.set(event, new Set());
        this.handlers.get(event)?.add(handler);
    }
}

function createFakePlayer(): FakePlayer {
    return new FakePlayer();
}

describe('VideoPlayerComponent', () => {
    let fixture: ComponentFixture<VideoPlayerComponent>;
    let player: FakePlayer;
    let videojs: ReturnType<typeof vi.fn>;
    let loader: ReturnType<typeof vi.fn>;

    const host = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const message = (): string =>
        host().querySelector('.video-player__message')?.textContent?.trim() ?? '';
    const mount = (): HTMLElement => host().querySelector('.video-player__mount') as HTMLElement;

    /** Рендер + afterNextRender + async-загрузка «библиотеки» + effect'ы */
    async function settle(): Promise<void> {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 0));
        await fixture.whenStable();
    }

    async function setup(inputs: Record<string, unknown> = {}): Promise<void> {
        fixture = TestBed.createComponent(VideoPlayerComponent);
        for (const [name, value] of Object.entries(inputs))
            fixture.componentRef.setInput(name, value);
        await settle();
    }

    beforeEach(() => {
        localStorage.clear();
        player = createFakePlayer();
        videojs = vi.fn(() => player);
        loader = vi.fn(async (): Promise<VideoJsRuntime> => ({
            videojs: videojs as unknown as VideoJsRuntime['videojs'],
            loadLanguage: async (lang) => (lang === 'zh' ? 'zh-CN' : lang),
        }));
        TestBed.configureTestingModule({
            providers: [{ provide: VIDEO_JS_LOADER, useValue: loader }],
        });
    });

    afterEach(() => {
        fixture?.destroy();
    });

    it('без src показывает сообщение и прячет плеер', async () => {
        await setup();

        expect(message()).toBe('Видео для этого урока ещё не загружено');
        expect(mount().hidden).toBe(true);
        expect(player.src).not.toHaveBeenCalled();
    });

    it('создаёт плеер в своём контейнере со скоростями 0,5–2× и горячими клавишами', async () => {
        await setup({ src: HLS_URL });

        const [video, options] = videojs.mock.calls[0] as [
            HTMLVideoElement,
            Record<string, unknown>,
        ];
        expect(video.tagName).toBe('VIDEO');
        expect(mount().contains(video)).toBe(true);
        expect(options['playbackRates']).toEqual([0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]);
        expect(options['userActions']).toEqual({ hotkeys: true });
        expect(options['language']).toBe('ru');
        expect(mount().hidden).toBe(false);
    });

    it('передаёт HLS-источник с MIME-типом', async () => {
        await setup({ src: HLS_URL });

        expect(player.src).toHaveBeenCalledWith({ src: HLS_URL, type: 'application/x-mpegURL' });
    });

    it('отклоняет javascript:-ссылку и не отдаёт её в video.js', async () => {
        await setup({ src: 'javascript:alert(1)' });

        expect(player.src).not.toHaveBeenCalled();
        expect(message()).toBe('Не удалось открыть видео: неподдерживаемая ссылка');
        expect(mount().hidden).toBe(true);
    });

    it('смена урока перезагружает источник, смена постера — нет', async () => {
        await setup({ src: HLS_URL });

        fixture.componentRef.setInput('poster', 'https://cdn.example.com/poster.jpg');
        await settle();
        expect(player.src).toHaveBeenCalledTimes(1);
        expect(player.poster).toHaveBeenLastCalledWith('https://cdn.example.com/poster.jpg');

        fixture.componentRef.setInput('src', MP4_URL);
        await settle();
        expect(player.src).toHaveBeenCalledTimes(2);
        expect(player.src).toHaveBeenLastCalledWith({ src: MP4_URL, type: 'video/mp4' });
    });

    it('продолжает с сохранённой позиции после загрузки метаданных', async () => {
        localStorage.setItem(POSITION_KEY, '120');
        await setup({ src: HLS_URL, resumeKey: 'lesson-28' });

        player.setDuration(600);
        player.emit('loadedmetadata');

        expect(player.currentTime).toHaveBeenCalledWith(120);
    });

    it('не продолжает, если до конца осталось меньше 15 секунд', async () => {
        localStorage.setItem(POSITION_KEY, '590');
        await setup({ src: HLS_URL, resumeKey: 'lesson-28' });

        player.setDuration(600);
        player.emit('loadedmetadata');

        expect(player.currentTime).not.toHaveBeenCalledWith(590);
    });

    it('позиция с сервера важнее localStorage', async () => {
        localStorage.setItem(POSITION_KEY, '120');
        await setup({ src: HLS_URL, resumeKey: 'lesson-28', serverResume: 240 });

        player.setDuration(600);
        player.emit('loadedmetadata');

        expect(player.currentTime).toHaveBeenCalledWith(240);
        expect(player.currentTime).not.toHaveBeenCalledWith(120);
    });

    it('серверная позиция, пришедшая после метаданных, применяется до старта просмотра', async () => {
        await setup({ src: HLS_URL, resumeKey: 'lesson-28' });
        player.paused.mockReturnValue(true);
        player.setDuration(600);
        player.emit('loadedmetadata');

        fixture.componentRef.setInput('serverResume', 180);
        await settle();

        expect(player.currentTime).toHaveBeenCalledWith(180);
    });

    it('запоздавшая серверная позиция не перематывает уже запущенное видео', async () => {
        await setup({ src: HLS_URL, resumeKey: 'lesson-28' });
        player.setDuration(600);
        player.emit('loadedmetadata');
        player.emit('play');
        player.paused.mockReturnValue(true);

        fixture.componentRef.setInput('serverResume', 180);
        await settle();

        expect(player.currentTime).not.toHaveBeenCalledWith(180);
    });

    it('сохраняет позицию на паузе и отдаёт (progress)', async () => {
        await setup({ src: HLS_URL, resumeKey: 'lesson-28' });
        const progress = vi.fn();
        fixture.componentInstance.progress.subscribe(progress);

        player.setDuration(600);
        player.emit('loadedmetadata');
        player.setTime(300);
        player.emit('pause');

        expect(localStorage.getItem(POSITION_KEY)).toBe('300');
        expect(progress).toHaveBeenCalledWith({
            currentTime: 300,
            duration: 600,
            percent: 50,
            paused: true,
        });
    });

    it('при смене урока позиция старого видео не попадает под ключ нового', async () => {
        await setup({ src: HLS_URL, resumeKey: 'lesson-28' });
        player.setDuration(600);
        player.emit('loadedmetadata');
        player.setTime(200);

        fixture.componentRef.setInput('src', MP4_URL);
        fixture.componentRef.setInput('resumeKey', 'lesson-29');
        await settle();
        // video.js может прислать pause уходящего видео уже после смены входов
        player.emit('pause');

        expect(localStorage.getItem(POSITION_KEY)).toBe('200');
        expect(localStorage.getItem('ngalg.video-position.lesson-29')).toBeNull();
    });

    it('по окончании видео очищает позицию и отдаёт (ended)', async () => {
        localStorage.setItem(POSITION_KEY, '120');
        await setup({ src: HLS_URL, resumeKey: 'lesson-28' });
        const ended = vi.fn();
        fixture.componentInstance.ended.subscribe(ended);

        player.setDuration(600);
        player.emit('loadedmetadata');
        player.emit('ended');

        expect(ended).toHaveBeenCalledTimes(1);
        expect(localStorage.getItem(POSITION_KEY)).toBeNull();
    });

    describe('(watchProgress): реально проигранное время', () => {
        /** Воспроизведение: timeupdate каждые 0,25 с от from до to */
        const play = (from: number, to: number): void => {
            for (let time = from; time <= to + 1e-9; time += 0.25) {
                player.setTime(time);
                player.emit('timeupdate');
            }
        };

        it('считает воспроизведение, раз в целую секунду', async () => {
            await setup({ src: HLS_URL });
            const watch = vi.fn();
            fixture.componentInstance.watchProgress.subscribe(watch);

            player.setDuration(6);
            player.emit('loadedmetadata');
            play(0, 3);

            expect(watch).toHaveBeenNthCalledWith(1, { watchedSeconds: 0, durationSeconds: 6 });
            expect(watch).toHaveBeenLastCalledWith({ watchedSeconds: 3, durationSeconds: 6 });
            expect(watch).toHaveBeenCalledTimes(4);
        });

        it('перемотка и прыжок на сохранённую позицию не засчитываются', async () => {
            localStorage.setItem(POSITION_KEY, '120');
            await setup({ src: HLS_URL, resumeKey: 'lesson-28' });
            const watch = vi.fn();
            fixture.componentInstance.watchProgress.subscribe(watch);

            player.setDuration(600);
            player.emit('loadedmetadata');
            player.emit('seeking');
            play(120, 122);
            player.emit('seeking');
            play(400, 401);

            expect(watch).toHaveBeenLastCalledWith({ watchedSeconds: 3, durationSeconds: 600 });
        });

        it('на паузе время не идёт, смена урока обнуляет счёт', async () => {
            await setup({ src: HLS_URL });
            const watch = vi.fn();
            fixture.componentInstance.watchProgress.subscribe(watch);

            player.setDuration(600);
            player.emit('loadedmetadata');
            play(0, 2);
            player.paused.mockReturnValue(true);
            play(2, 10);
            player.paused.mockReturnValue(false);
            expect(watch).toHaveBeenLastCalledWith({ watchedSeconds: 2, durationSeconds: 600 });

            fixture.componentRef.setInput('src', MP4_URL);
            await settle();
            player.setDuration(300);
            player.emit('loadedmetadata');
            expect(watch).toHaveBeenLastCalledWith({ watchedSeconds: 0, durationSeconds: 300 });
        });
    });

    it('ставит доступное имя с названием урока', async () => {
        await setup({ src: HLS_URL, videoTitle: 'linkedSignal' });

        expect(player.el().getAttribute('aria-label')).toBe('Видеоурок «linkedSignal»');
    });

    it('показывает ошибку, если библиотека не загрузилась', async () => {
        loader.mockRejectedValueOnce(new Error('chunk load failed'));
        await setup({ src: HLS_URL });

        expect(message()).toBe('Не удалось загрузить плеер. Обновите страницу');
        expect(host().querySelector('[role="alert"]')).not.toBeNull();
    });

    it('освобождает плеер при уничтожении компонента', async () => {
        await setup({ src: HLS_URL });

        fixture.destroy();

        expect(player.dispose).toHaveBeenCalledTimes(1);
    });
});

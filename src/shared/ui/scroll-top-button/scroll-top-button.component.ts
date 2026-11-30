import {
    ChangeDetectionStrategy,
    Component,
    DOCUMENT,
    DestroyRef,
    afterNextRender,
    inject,
    input,
    signal,
} from '@angular/core';

import { IconComponent } from '../icon/icon.component';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/**
 * Кнопка «Наверх». Появляется, когда страницу прокрутили дальше порога
 * (по умолчанию — на высоту экрана), и плавно возвращает в начало.
 *
 * Компонент не знает, где стоит: позиционирует его родитель (fixed-контейнер страницы).
 *
 * Доступность:
 *   - скрытая кнопка — visibility: hidden, поэтому её нет ни в Tab-порядке, ни у скринридера;
 *   - после прокрутки фокус переносится на focusTargetId: иначе пользователь клавиатуры
 *     остаётся «внизу» и следующий Tab уводит его обратно в футер;
 *   - prefers-reduced-motion — прокрутка без анимации.
 */
@Component({
    selector: 'app-scroll-top-button',
    standalone: true,
    imports: [IconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '[class.is-visible]': 'visible()' },
    template: `
        <button
            type="button"
            class="scroll-top"
            [attr.aria-label]="label()"
            [title]="label()"
            (click)="scrollToTop()"
        >
            <app-icon
                name="arrow-up"
                size="m"
            />
        </button>
    `,
    styleUrl: './scroll-top-button.component.scss',
})
export class ScrollTopButtonComponent {
    /** Доступное имя и подсказка: «Наверх» — текст приходит со страницы на её языке */
    readonly label = input.required<string>();
    /** Порог появления, px. null — одна высота окна */
    readonly threshold = input<number | null>(null);
    /** id элемента, который получит фокус после прокрутки (обычно первая секция страницы) */
    readonly focusTargetId = input<string | null>(null);

    protected readonly visible = signal(false);

    private readonly document = inject(DOCUMENT);
    private readonly window = this.document.defaultView;

    constructor() {
        const destroyRef = inject(DestroyRef);

        // Только в браузере: на сервере нет ни прокрутки, ни window
        afterNextRender(() => {
            const win = this.window;
            if (!win) return;

            // signal.set с тем же значением не запускает перерисовку — на каждом событии scroll дёшево
            const update = (): void =>
                this.visible.set(win.scrollY > (this.threshold() ?? win.innerHeight));

            update();
            win.addEventListener('scroll', update, { passive: true });
            destroyRef.onDestroy(() => win.removeEventListener('scroll', update));
        });
    }

    protected scrollToTop(): void {
        const win = this.window;
        if (!win) return;

        const reduceMotion = win.matchMedia?.(REDUCED_MOTION).matches ?? false;
        win.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });

        this.moveFocus();
    }

    private moveFocus(): void {
        const id = this.focusTargetId();
        const target = id ? this.document.getElementById(id) : null;
        if (!target) return;

        // Секция по умолчанию не фокусируема: tabindex="-1" — фокус программно, но не по Tab
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        // preventScroll: иначе фокус мгновенно «прыгнет» и оборвёт плавную прокрутку
        target.focus({ preventScroll: true });
    }
}

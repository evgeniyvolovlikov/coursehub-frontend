import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    afterNextRender,
    inject,
    signal,
} from '@angular/core';

import {
    HERO_GRAPH_LABELS,
    HERO_GRAPH_NODES,
    HERO_GRAPH_ORBITS,
} from '../../../../model/landing.content';

/**
 * «Граф сигналов» на главном экране: сфера из узлов с орбитами на CSS 3D, без WebGL
 * и без библиотек — ноль килобайт к бандлу, кроме разметки.
 *
 * SSR: разметка узлов детерминирована (HERO_GRAPH_NODES), сервер отдаёт неподвижную
 * сферу — это и есть статичная заглушка. Вращение включается только в браузере
 * (afterNextRender) и только пока граф виден на экране (IntersectionObserver):
 * пролистали ниже — анимация на паузе и не тратит батарею.
 * prefers-reduced-motion — анимации нет совсем (в стилях).
 *
 * Декоративный: для скринридера описание задаёт родитель (role="img" + aria-label).
 */
@Component({
    selector: 'app-hero-signal-graph',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'aria-hidden': 'true',
        '[class.is-live]': 'live()',
    },
    template: `
        <span class="graph__glow"></span>
        <span class="graph__stage">
            <span class="graph__sphere">
                @for (angle of orbits; track angle) {
                    <span
                        class="graph__orbit"
                        [style.--orbit-angle]="angle"
                    ></span>
                }
                @for (node of nodes; track $index) {
                    <span
                        class="graph__node"
                        [class.graph__node--hot]="node.hot"
                        [style.--x]="node.x"
                        [style.--y]="node.y"
                        [style.--z]="node.z"
                    ></span>
                }
            </span>
        </span>
        @for (label of labels; track label.text) {
            <span
                class="graph__label"
                [class.graph__label--accent]="label.accent"
                [attr.data-position]="label.position"
                >{{ label.text }}</span
            >
        }
    `,
    styleUrl: './hero-signal-graph.component.scss',
})
export class HeroSignalGraphComponent {
    protected readonly nodes = HERO_GRAPH_NODES;
    protected readonly orbits = HERO_GRAPH_ORBITS;
    protected readonly labels = HERO_GRAPH_LABELS;

    /** true — граф на экране и вращается; на сервере всегда false */
    protected readonly live = signal(false);

    constructor() {
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const destroyRef = inject(DestroyRef);

        afterNextRender(() => {
            const view = host.ownerDocument.defaultView;
            if (!view) return;
            if (typeof view.IntersectionObserver !== 'function') {
                this.live.set(true);
                return;
            }
            const observer = new view.IntersectionObserver(([entry]) =>
                this.live.set(entry?.isIntersecting ?? false),
            );
            observer.observe(host);
            destroyRef.onDestroy(() => observer.disconnect());
        });
    }
}

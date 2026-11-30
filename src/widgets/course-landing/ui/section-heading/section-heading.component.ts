import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Шапка секции: H2 → лид. Подписи-«надзаголовки» над H2 убраны: заголовок говорит сам за себя.
 * headingId обязателен: секция ссылается на него через aria-labelledby,
 * и скринридер объявляет регион по заголовку.
 */
@Component({
    selector: 'app-section-heading',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '[class.section-heading--center]': 'align() === "center"' },
    template: `
        <h2
            class="section-heading__title"
            [id]="headingId()"
        >
            {{ heading() }}
        </h2>
        @if (lead()) {
            <p class="section-heading__lead">{{ lead() }}</p>
        }
        <ng-content />
    `,
    styles: `
        :host {
            display: block;
            margin-bottom: var(--unit-12);
        }

        :host(.section-heading--center) {
            text-align: center;

            .section-heading__title,
            .section-heading__lead {
                margin-inline: auto;
            }
        }

        .section-heading__title {
            max-width: 52rem;
            margin: 0 0 var(--unit-4);
            color: var(--text-primary);
            font-size: clamp(1.75rem, 3.6vw, 2.75rem);
            font-weight: var(--font-weight-bold);
            line-height: 1.15;
            letter-spacing: -0.02em;
            text-wrap: balance;
        }

        .section-heading__lead {
            max-width: 42rem;
            margin: 0;
            color: var(--text-secondary);
            font-size: var(--font-size-lg);
            line-height: var(--line-height-relaxed);
            text-wrap: pretty;
        }
    `,
})
export class SectionHeadingComponent {
    readonly headingId = input.required<string>();
    /** Не `title`: одноимённый атрибут остался бы на хосте и дал бы браузерную подсказку */
    readonly heading = input.required<string>();
    readonly lead = input<string>('');
    readonly align = input<'start' | 'center'>('start');
}

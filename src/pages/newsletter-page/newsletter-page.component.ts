import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    signal,
    untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import type { Observable } from 'rxjs';

import { NewsletterApiService } from '@entities/newsletter';

import { isApiError } from '@shared/api/api-error';
import { createLatestRequest } from '@shared/api/request-state';
import { injectDemoMode } from '@shared/config/environment.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { SeoService } from '@shared/lib/seo';
import { ButtonComponent } from '@shared/ui/button';
import { IconComponent } from '@shared/ui/icon';
import { LoaderComponent } from '@shared/ui/loader';

export type NewsletterPageMode = 'confirm' | 'unsubscribe';

type PageState = 'idle' | 'working' | 'done' | 'invalid' | 'error';

const HTTP_BAD_REQUEST = 400;

/**
 * Ссылки из писем рассылки: /newsletter/confirm?token=… и /newsletter/unsubscribe?id=…&token=….
 *
 * Подтверждение отправляется сразу при открытии страницы. Отписка — только по кнопке:
 * почтовые сканеры открывают ссылки из писем, и автоматическая отписка по одному
 * открытию отписывала бы людей без их ведома (почтовые клиенты отписывают отдельно —
 * в один клик, заголовком List-Unsubscribe).
 */
@Component({
    selector: 'app-newsletter-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, TranslocoPipe, ButtonComponent, IconComponent, LoaderComponent],
    templateUrl: './newsletter-page.component.html',
    styleUrl: './newsletter-page.component.scss',
})
export class NewsletterPageComponent {
    private readonly api = inject(NewsletterApiService);
    private readonly seo = inject(SeoService);
    private readonly transloco = inject(TranslocoService);
    private readonly request = createLatestRequest();

    /** Из data маршрута (withComponentInputBinding) */
    readonly mode = input.required<NewsletterPageMode>();
    /** Query-параметры ссылки из письма */
    readonly token = input<string>();
    readonly id = input<string>();

    protected readonly state = signal<PageState>('idle');
    protected readonly demoMode = injectDemoMode();
    protected readonly homeLink = RouteBuilder.HOME();
    protected readonly courseLink = this.demoMode
        ? RouteBuilder.HOME()
        : RouteBuilder.DEFAULT_COURSE();

    /** Ключ словаря: newsletter.confirm.* или newsletter.unsubscribe.* */
    protected readonly scope = computed(() => `newsletter.${this.mode()}`);

    constructor() {
        effect(() => {
            const mode = this.mode();
            const token = this.token();
            const id = this.id();
            untracked(() => this.init(mode, token, id));
        });
    }

    protected unsubscribe(): void {
        const id = this.id();
        const token = this.token();
        if (!id || !token) return;
        this.run(this.api.unsubscribe(id, token));
    }

    protected retry(): void {
        if (this.mode() === 'confirm') this.confirm();
        else this.unsubscribe();
    }

    private init(mode: NewsletterPageMode, token?: string, id?: string): void {
        this.seo.setPage({
            title: `${this.transloco.translate(`newsletter.${mode}.title`)} | ngalg`,
            description: this.transloco.translate('newsletter.landing.lead'),
            path: `/newsletter/${mode}`,
            noindex: true,
        });
        if (!token || (mode === 'unsubscribe' && !id)) {
            this.state.set('invalid');
            return;
        }
        if (mode === 'confirm') this.confirm();
        else this.state.set('idle');
    }

    private confirm(): void {
        const token = this.token();
        if (!token) return;
        this.run(this.api.confirm(token));
    }

    private run(source$: Observable<void>): void {
        this.state.set('working');
        this.request.run(source$, {
            next: () => this.state.set('done'),
            error: (err: unknown) =>
                this.state.set(
                    isApiError(err) && err.statusCode === HTTP_BAD_REQUEST ? 'invalid' : 'error',
                ),
        });
    }
}

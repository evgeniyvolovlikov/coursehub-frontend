import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { ContactSupportFormComponent } from '@features/contact-support';

import {
    SUPPORT_CATEGORY_LABEL_KEY,
    SUPPORT_STATUS_LABEL_KEY,
    SupportApiService,
    countOpenTickets,
    formatSupportDate,
} from '@entities/support';

import { getErrorMessage } from '@shared/api/api-error';
import { SUPPORT_LIMITS, type SupportTicket } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectDemoMode } from '@shared/config/environment.config';
import { LanguageStore, injectTranslate } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';

/**
 * Вкладка «Поддержка» в профиле: форма обращения и «Мои обращения» с ответами.
 * Ответ приходит и письмом — на языке, на котором было отправлено обращение.
 */
@Component({
    selector: 'app-account-support-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ContactSupportFormComponent, ButtonComponent, TranslocoPipe],
    templateUrl: './account-support-page.component.html',
    styleUrl: './account-support-page.component.scss',
})
export class AccountSupportPageComponent {
    protected readonly demoMode = injectDemoMode();
    private readonly api = inject(SupportApiService);
    private readonly language = inject(LanguageStore);
    private readonly translate = injectTranslate();
    private readonly request = createLatestRequest();

    protected readonly categoryLabelKey = SUPPORT_CATEGORY_LABEL_KEY;
    protected readonly statusLabelKey = SUPPORT_STATUS_LABEL_KEY;

    protected readonly tickets = signal<SupportTicket[] | null>(null);
    protected readonly error = signal<string | null>(null);
    protected readonly loading = this.request.loading;

    protected readonly limitReached = computed(
        () => countOpenTickets(this.tickets() ?? []) >= SUPPORT_LIMITS.MAX_OPEN_PER_USER,
    );

    constructor() {
        this.load();
    }

    protected onCreated(ticket: SupportTicket): void {
        this.tickets.update((list) => [ticket, ...(list ?? [])]);
    }

    protected retry(): void {
        this.load();
    }

    protected formatDate(iso: string): string {
        return formatSupportDate(iso, this.language.lang());
    }

    private load(): void {
        this.error.set(null);
        this.request.run(this.api.mine(), {
            next: (tickets) => this.tickets.set(tickets),
            error: (err: unknown) =>
                this.error.set(getErrorMessage(err, this.translate('support.mine.loadError'))),
        });
    }
}

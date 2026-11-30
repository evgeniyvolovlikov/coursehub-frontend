import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import {
    SUPPORT_CATEGORY_LABEL_KEY,
    SUPPORT_STATUS_LABEL_KEY,
    SupportApiService,
    formatSupportDate,
} from '@entities/support';

import { getErrorMessage } from '@shared/api/api-error';
import {
    type AdminSupportTicket,
    SUPPORT_LIMITS,
    type SupportStatus,
    type SupportTicketPage,
} from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectDemoMode } from '@shared/config/environment.config';
import { LanguageStore, injectTranslate } from '@shared/i18n';
import { ConfirmService } from '@shared/services/confirm.service';
import { ButtonComponent } from '@shared/ui/button';
import { type TabItem, TabsComponent } from '@shared/ui/tabs';
import { TextareaComponent } from '@shared/ui/textarea';
import { ToastStore } from '@shared/ui/toast';

type Filter = SupportStatus | 'ALL';

const FILTERS: readonly Filter[] = ['OPEN', 'ANSWERED', 'CLOSED', 'ALL'];

/**
 * Обращения (админ): очередь по статусам, ответ (уходит пользователю письмом и виден
 * в его профиле) и закрытие. Ответ можно отредактировать — письмо уйдёт повторно.
 */
@Component({
    selector: 'app-support-admin-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        ButtonComponent,
        TabsComponent,
        TextareaComponent,
        TranslocoPipe,
    ],
    templateUrl: './support-admin-page.component.html',
    styleUrl: './support-admin-page.component.scss',
})
export class SupportAdminPageComponent {
    private readonly api = inject(SupportApiService);
    private readonly language = inject(LanguageStore);
    private readonly confirmService = inject(ConfirmService);
    private readonly toast = inject(ToastStore);
    protected readonly demoMode = injectDemoMode();
    private readonly translate = injectTranslate();
    private readonly request = createLatestRequest();

    protected readonly categoryLabelKey = SUPPORT_CATEGORY_LABEL_KEY;
    protected readonly statusLabelKey = SUPPORT_STATUS_LABEL_KEY;

    protected readonly filter = signal<Filter>('OPEN');
    protected readonly page = signal<SupportTicketPage | null>(null);
    protected readonly error = signal<string | null>(null);
    protected readonly loading = this.request.loading;

    /** Обращение, на которое сейчас пишется ответ */
    protected readonly editingId = signal<string | null>(null);
    protected readonly busyId = signal<string | null>(null);
    protected readonly replyControl = new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(SUPPORT_LIMITS.REPLY_MAX_LENGTH)],
    });

    protected readonly tabItems = computed<TabItem<Filter>[]>(() => {
        const counts = this.page()?.counts;
        return FILTERS.map((id) => {
            const label = this.translate(`supportAdmin.filter.${id}`);
            const count = id === 'ALL' || !counts ? null : counts[id];
            return { id, label: count === null ? label : `${label} · ${count}` };
        });
    });

    constructor() {
        this.load();
    }

    protected changeFilter(filter: Filter): void {
        this.filter.set(filter);
        this.cancelReply();
        this.load();
    }

    protected retry(): void {
        this.load();
    }

    protected startReply(ticket: AdminSupportTicket): void {
        this.editingId.set(ticket.id);
        this.replyControl.reset(ticket.reply ?? '');
    }

    protected cancelReply(): void {
        this.editingId.set(null);
        this.replyControl.reset('');
    }

    protected sendReply(ticket: AdminSupportTicket): void {
        if (this.replyControl.invalid || !this.replyControl.value.trim()) {
            this.replyControl.markAsTouched();
            return;
        }
        this.busyId.set(ticket.id);
        this.api.reply(ticket.id, this.replyControl.value.trim()).subscribe({
            next: ({ ticket: updated, emailSent }) => {
                this.busyId.set(null);
                this.cancelReply();
                this.replace(updated);
                if (this.demoMode) {
                    this.toast.success(this.translate('demoFeatures.supportSaved'));
                } else if (emailSent) {
                    this.toast.success(this.translate('supportAdmin.toast.replied'));
                } else {
                    this.toast.error(this.translate('supportAdmin.toast.repliedNoEmail'));
                }
                this.load();
            },
            error: (err: unknown) => {
                this.busyId.set(null);
                this.toast.error(
                    getErrorMessage(err, this.translate('supportAdmin.toast.replyError')),
                );
            },
        });
    }

    protected async close(ticket: AdminSupportTicket): Promise<void> {
        const ok = await this.confirmService.confirm({
            title: this.translate('supportAdmin.confirm.title'),
            message: this.translate('supportAdmin.confirm.message', { subject: ticket.subject }),
            confirmLabel: this.translate('supportAdmin.confirm.ok'),
        });
        if (!ok) return;
        this.busyId.set(ticket.id);
        this.api.close(ticket.id).subscribe({
            next: (updated) => {
                this.busyId.set(null);
                if (this.editingId() === ticket.id) this.cancelReply();
                this.replace(updated);
                this.toast.success(this.translate('supportAdmin.toast.closed'));
                this.load();
            },
            error: (err: unknown) => {
                this.busyId.set(null);
                this.toast.error(
                    getErrorMessage(err, this.translate('supportAdmin.toast.closeError')),
                );
            },
        });
    }

    protected formatDate(iso: string): string {
        return formatSupportDate(iso, this.language.lang());
    }

    /** Мгновенно обновить карточку, не дожидаясь перезагрузки очереди */
    private replace(updated: AdminSupportTicket): void {
        this.page.update((page) =>
            page
                ? {
                      ...page,
                      items: page.items.map((item) => (item.id === updated.id ? updated : item)),
                  }
                : page,
        );
    }

    private load(): void {
        this.error.set(null);
        const filter = this.filter();
        this.request.run(this.api.list(filter === 'ALL' ? null : filter), {
            next: (page) => this.page.set(page),
            error: (err: unknown) =>
                this.error.set(getErrorMessage(err, this.translate('supportAdmin.loadError'))),
        });
    }
}

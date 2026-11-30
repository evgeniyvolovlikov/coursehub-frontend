import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    input,
    output,
    untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { COMMENT_BODY_MAX_LENGTH } from '@shared/api/contracts';
import { injectTranslate } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { TextareaComponent } from '@shared/ui/textarea';

export interface CommentSubmit {
    body: string;
    /** Родитель вызывает после успешного ответа сервера: форма очищается */
    reset: () => void;
}

/**
 * Форма комментария: новый, ответ и правка. Dumb: что отправлять и куда, решает родитель;
 * форма очищается, только когда сервер принял текст (reset в событии), — при ошибке
 * написанное не теряется. Ctrl/⌘ + Enter — отправить.
 */
@Component({
    selector: 'app-comment-form',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ReactiveFormsModule, TextareaComponent, ButtonComponent, TranslocoPipe],
    template: `
        <form
            class="comment-form"
            [formGroup]="form"
            (ngSubmit)="submit()"
            (keydown)="onKeydown($event)"
        >
            <app-textarea
                formControlName="body"
                [placeholder]="placeholder() ?? ('comments.form.placeholder' | transloco)"
                [rows]="rows()"
                [errorMessage]="tooLongMessage()"
            />
            <div class="comment-form__footer">
                <span
                    class="comment-form__counter"
                    [class.comment-form__counter--over]="isTooLong()"
                    aria-live="polite"
                    >{{ length() }} / {{ maxLength }}</span
                >
                <div class="comment-form__actions">
                    @if (cancellable()) {
                        <button
                            app-button
                            type="button"
                            variant="clear"
                            size="s"
                            (click)="cancelled.emit()"
                        >
                            {{ 'comments.form.cancel' | transloco }}
                        </button>
                    }
                    <button
                        app-button
                        type="submit"
                        variant="filled"
                        size="s"
                        [loading]="pending()"
                        [disabled]="!canSubmit()"
                    >
                        {{ submitLabel() ?? ('comments.form.submit' | transloco) }}
                    </button>
                </div>
            </div>
        </form>
    `,
    styleUrl: './comment-form.component.scss',
})
export class CommentFormComponent {
    private readonly translate = injectTranslate();
    readonly initialValue = input<string>('');
    /** null — «Напишите комментарий…» на языке интерфейса */
    readonly placeholder = input<string | null>(null);
    /** null — «Отправить» на языке интерфейса */
    readonly submitLabel = input<string | null>(null);
    readonly rows = input<number>(3);
    readonly pending = input<boolean>(false);
    readonly cancellable = input<boolean>(false);

    readonly submitted = output<CommentSubmit>();
    readonly cancelled = output<void>();

    protected readonly maxLength = COMMENT_BODY_MAX_LENGTH;
    protected readonly control = new FormControl('', { nonNullable: true });
    /**
     * [formGroup] на <form> обязателен: без него ReactiveFormsModule не вешает директиву
     * на форму, (ngSubmit) не перехватывает отправку, и браузер перезагружает страницу.
     */
    protected readonly form = new FormGroup({ body: this.control });

    private readonly value = toSignal(this.control.valueChanges, { initialValue: '' });
    /** Сервер обрезает пробелы по краям — считаем так же */
    private readonly body = computed(() => this.value().trim());

    protected readonly length = computed(() => this.body().length);
    protected readonly isTooLong = computed(() => this.length() > COMMENT_BODY_MAX_LENGTH);
    protected readonly tooLongMessage = computed(() =>
        this.isTooLong()
            ? this.translate('comments.form.tooLong', { max: COMMENT_BODY_MAX_LENGTH })
            : '',
    );
    /** Правка без изменений — не отправляем: пометка «изменено» не нужна */
    protected readonly canSubmit = computed(
        () =>
            !this.pending() &&
            this.length() > 0 &&
            !this.isTooLong() &&
            this.body() !== this.initialValue().trim(),
    );

    constructor() {
        effect(() => {
            const initial = this.initialValue();
            untracked(() => this.control.setValue(initial));
        });
    }

    protected submit(): void {
        if (!this.canSubmit()) return;
        this.submitted.emit({ body: this.body(), reset: () => this.control.setValue('') });
    }

    protected onKeydown(event: KeyboardEvent): void {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            this.submit();
        }
    }
}

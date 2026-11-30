import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    output,
    signal,
    untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';
import { startWith } from 'rxjs';

import {
    CourseSkeletonSection,
    CreateLessonDto,
    LESSON_LIMITS,
    LessonDetail,
    TextFormat,
    TextFormatSchema,
    UpdateLessonDto,
} from '@shared/api/contracts';
import { injectDemoMode } from '@shared/config/environment.config';
import { injectTranslate } from '@shared/i18n';
import {
    hasModuleRanges,
    moduleLabel,
    resolveSectionForLesson,
} from '@shared/lib/curriculum/module-ranges';
import { createSubmitTracker } from '@shared/lib/forms/submit-tracker';
import { ButtonComponent } from '@shared/ui/button';
import { CheckboxComponent } from '@shared/ui/checkbox';
import { ContentPlaceholderComponent } from '@shared/ui/content-placeholder';
import { InputComponent } from '@shared/ui/input';
import { ModalComponent } from '@shared/ui/modal';
import { TextareaComponent } from '@shared/ui/textarea';

import { DEFAULT_TEXT_FORMAT, LESSON_BLOCK_TYPE } from '../../model/lesson-text-format.constants';
import { LessonTextBlockFormComponent } from '../lesson-text-block-form/lesson-text-block-form.component';

/** Порядковый номер в UI 1-based (бекенд допускает @Min(0), форма строже — это безопасно) */
const SEQUENCE_ORDER_MIN = 1;

/** Общие поля create/update; блок и секция собираются отдельно — у них разная семантика */
type LessonBasePayload = Omit<CreateLessonDto, 'sectionId' | 'block'>;

/**
 * Модалка создания/редактирования урока. Dumb: сетевой логики нет, только форма и outputs.
 *
 * Что изменено:
 *  - типы из @shared/api/contracts (а не из @deprecated-шимов @shared/types/*);
 *  - блок собирается из литералов ('TEXT', TextFormat) — раньше UI.TEXT без `as const`
 *    расширялся до string и не проходил в строгий CreateLessonDto;
 *  - контрол `block.type` удалён: пользователь его не меняет, это константа, а не данные формы;
 *  - B9: в PATCH пустая секция/контент уходят как null («очистить»), а не пропадают из тела;
 *  - автомат «ждём результат сохранения» → createSubmitTracker (был скопирован в 4 модалки);
 *  - два effect синхронизации формы → один; мёртвый computed durationMinutes удалён
 *    (он читал значение контрола, а не сигнал, и никогда не пересчитывался).
 */
@Component({
    selector: 'app-lesson-form-modal',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        ButtonComponent,
        InputComponent,
        TextareaComponent,
        CheckboxComponent,
        ContentPlaceholderComponent,
        ModalComponent,
        LessonTextBlockFormComponent,
        TranslocoPipe,
    ],
    templateUrl: './lesson-form-modal.component.html',
    styleUrl: './lesson-form-modal.component.scss',
})
export class LessonFormModalComponent {
    protected readonly demoMode = injectDemoMode();
    private readonly translate = injectTranslate();
    private readonly fb = inject(NonNullableFormBuilder);

    readonly sections = input<CourseSkeletonSection[]>([]);
    /**
     * Устарело: модуль урока выбирать нельзя, вход оставлен только ради совместимости
     * с lesson-manager (он его передаёт). Можно удалить вместе с привязкой у родителя.
     */
    readonly defaultSectionId = input<string | null>(null);
    readonly lessonToEdit = input<LessonDetail | null>(null);
    readonly isMutating = input<boolean>(false);
    /** Ошибка последней операции из стора: если сохранение не удалось, модалка остаётся открытой */
    readonly error = input<string | null>(null);
    readonly isOpen = input<boolean>(false);
    readonly nextOrder = input<number>(SEQUENCE_ORDER_MIN);

    readonly isOpenChange = output<boolean>();
    readonly createLesson = output<CreateLessonDto>();
    readonly updateLesson = output<{ id: string; dto: UpdateLessonDto }>();
    readonly cancelEdit = output<void>();

    protected readonly editingLessonId = signal<string | null>(null);

    private readonly submit = createSubmitTracker({
        pending: this.isMutating,
        error: this.error,
        onSuccess: () => this.closeModal(),
    });
    /** Ошибка неудавшегося сохранения; сбрасывается при следующей отправке и закрытии */
    protected readonly saveError = this.submit.saveError;

    /** Лимиты — зеркало manage-lesson.dto.ts: 400 ловится до запроса */
    protected readonly lessonForm = this.fb.group({
        sequenceOrder: this.fb.control(SEQUENCE_ORDER_MIN, [
            Validators.required,
            Validators.min(SEQUENCE_ORDER_MIN),
        ]),
        title: this.fb.control('', [
            Validators.required,
            Validators.maxLength(LESSON_LIMITS.TITLE),
        ]),
        description: this.fb.control('', [Validators.maxLength(LESSON_LIMITS.DESCRIPTION)]),
        videoUrl: this.fb.control(''),
        durationSeconds: this.fb.control(0, [Validators.min(0)]),
        // Курс бесплатный целиком: новый урок по умолчанию открыт всем (доступ к платным
        // урокам выдать сейчас нечем — без галочки урок не откроет никто, кроме админа)
        isFree: this.fb.control(true),
        hasCodeEditor: this.fb.control(false),
        block: this.fb.group({
            data: this.fb.group({
                // Явный TextFormat: иначе fb выведет FormControl<string>
                format: this.fb.control<TextFormat>(DEFAULT_TEXT_FORMAT),
                content: this.fb.control('', [Validators.maxLength(LESSON_LIMITS.CONTENT)]),
            }),
        }),
    });

    protected get blockDataGroup(): FormGroup {
        return this.lessonForm.controls.block.controls.data;
    }

    /**
     * У курса заданы диапазоны модулей — модуль урока вычисляет сервер по номеру урока.
     * Без диапазонов урок сохраняется без модуля и получит его, когда диапазоны зададут:
     * ручного выбора модуля нет нигде (правило силлабуса).
     */
    protected readonly isModuleComputed = computed(() => hasModuleRanges(this.sections()));

    private readonly sequenceOrderValue = toSignal(
        this.lessonForm.controls.sequenceOrder.valueChanges.pipe(
            startWith(this.lessonForm.controls.sequenceOrder.value),
        ),
        { initialValue: SEQUENCE_ORDER_MIN },
    );

    /** Предпросмотр модуля по номеру урока — тем же правилом, что на сервере */
    protected readonly computedModule = computed(() => {
        const section = resolveSectionForLesson(
            Math.round(Number(this.sequenceOrderValue())),
            this.sections(),
        );
        return section ? moduleLabel(section, this.translate) : null;
    });

    constructor() {
        // Одна точка синхронизации формы с режимом: редактирование — данные урока, создание — чистая форма
        effect(() => {
            const open = this.isOpen();
            const detail = this.lessonToEdit();
            if (!open && !detail) return;

            untracked(() => (detail ? this.fillForEdit(detail) : this.resetForCreate()));
        });
    }

    protected onModalOpenChange(open: boolean): void {
        this.submit.reset();
        this.isOpenChange.emit(open);
        if (!open) {
            this.editingLessonId.set(null);
            this.cancelEdit.emit();
        }
    }

    protected closeModal(): void {
        this.onModalOpenChange(false);
    }

    protected submitLesson(): void {
        if (this.lessonForm.invalid || this.isMutating()) return;

        const raw = this.lessonForm.getRawValue();
        const content = raw.block.data.content.trim();

        // TextFormatSchema.parse: select отдаёт string — проверяем тем же Zod, что и ответы API
        const block: CreateLessonDto['block'] = content
            ? {
                  type: LESSON_BLOCK_TYPE,
                  data: { format: TextFormatSchema.parse(raw.block.data.format), content },
              }
            : undefined;

        const base: LessonBasePayload = {
            sequenceOrder: Math.round(Number(raw.sequenceOrder)) || SEQUENCE_ORDER_MIN,
            title: raw.title.trim(),
            description: raw.description.trim() || undefined,
            // '' не пройдёт @IsUrl — пустое поле не отправляем
            videoUrl: raw.videoUrl.trim() || undefined,
            durationSeconds: Math.max(0, Math.round(Number(raw.durationSeconds)) || 0),
            isFree: raw.isFree,
            hasCodeEditor: raw.hasCodeEditor,
        };

        const editingId = this.editingLessonId();

        // Модалка остаётся открытой: закроет её submit-tracker после успешного сохранения
        this.submit.begin();

        // Модуль вычисляется сервером: sectionId не отправляется вовсе (иначе при смене номера
        // урока старый sectionId дал бы 400 LessonModuleMismatch)
        if (editingId) {
            // B9: в PATCH null = «очистить», undefined = «не менять». Без null нельзя было
            // открепить урок от секции или стереть его текст
            this.updateLesson.emit({
                id: editingId,
                dto: {
                    ...base,
                    // Пустое поле при редактировании — «очистить», а не «не менять»
                    description: base.description ?? null,
                    videoUrl: base.videoUrl ?? null,
                    block: block ?? null,
                },
            });
        } else {
            this.createLesson.emit({
                ...base,
                ...(block ? { block } : {}),
            });
        }
    }

    private fillForEdit(detail: LessonDetail): void {
        this.editingLessonId.set(detail.id);
        this.lessonForm.reset({
            sequenceOrder: detail.sequenceOrder,
            title: detail.title,
            description: detail.description ?? '',
            videoUrl: detail.videoUrl ?? '',
            durationSeconds: detail.durationSeconds,
            isFree: detail.isFree,
            hasCodeEditor: detail.hasCodeEditor,
            block: {
                data: {
                    format: detail.block?.data.format ?? DEFAULT_TEXT_FORMAT,
                    content: detail.block?.data.content ?? '',
                },
            },
        });
    }

    private resetForCreate(): void {
        this.editingLessonId.set(null);
        this.lessonForm.reset({
            sequenceOrder: this.nextOrder(),
            isFree: true,
            block: { data: { format: DEFAULT_TEXT_FORMAT, content: '' } },
        });
    }
}

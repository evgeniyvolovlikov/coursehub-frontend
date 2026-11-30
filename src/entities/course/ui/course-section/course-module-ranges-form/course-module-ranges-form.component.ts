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
import {
    FormControl,
    FormGroup,
    NonNullableFormBuilder,
    ReactiveFormsModule,
} from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';
import { map, startWith } from 'rxjs';

import {
    CourseSkeletonSection,
    ReplaceModuleRangesDto,
    formatModuleNumber,
} from '@shared/api/contracts';
import { injectTranslate } from '@shared/i18n';
import { ModuleRangeDraft, findModuleRangeProblems } from '@shared/lib/curriculum/module-ranges';
import { createSubmitTracker } from '@shared/lib/forms/submit-tracker';
import { ButtonComponent } from '@shared/ui/button';
import { InputComponent } from '@shared/ui/input';
import { ModalComponent } from '@shared/ui/modal';

interface RangeRowValue {
    from: string;
    to: string;
}

type RangeRowForm = FormGroup<{ from: FormControl<string>; to: FormControl<string> }>;

/** '' — секция не модуль; иначе целое число (проверку «от 1» делают правила модулей) */
const toNumber = (value: string): number | null => {
    const trimmed = value.trim();
    return trimmed === '' ? null : Number(trimmed);
};

/**
 * Диапазоны модулей курса: все секции разом, как PUT /courses/:id/module-ranges.
 * Почему не поле в форме секции: сдвиг границы между 02 и 03 — правка двух диапазонов
 * сразу, а промежуточное состояние (дыра или пересечение) сервер не примет.
 *
 * Пустые «с» и «по» — секция не модуль. Подсказки считаются на клиенте теми же правилами,
 * что на сервере; окончательную проверку делает сервер (ошибка 400 показывается здесь же).
 */
@Component({
    selector: 'app-course-module-ranges-form-modal',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ReactiveFormsModule, ButtonComponent, InputComponent, ModalComponent, TranslocoPipe],
    templateUrl: './course-module-ranges-form.component.html',
    styleUrl: './course-module-ranges-form.component.scss',
})
export class CourseModuleRangesFormModalComponent {
    private readonly translate = injectTranslate();
    private readonly fb = inject(NonNullableFormBuilder);

    readonly sections = input.required<CourseSkeletonSection[]>();
    /** Максимальный номер урока в курсе: каждый урок обязан попасть в модуль */
    readonly maxLessonNumber = input<number | null>(null);
    readonly isMutating = input<boolean>(false);
    readonly error = input<string | null>(null);
    readonly isOpen = input<boolean>(false);

    readonly isOpenChange = output<boolean>();
    readonly save = output<ReplaceModuleRangesDto>();

    private readonly submit = createSubmitTracker({
        pending: this.isMutating,
        error: this.error,
        onSuccess: () => this.close(),
    });

    /** Сообщения сервера приходят одной строкой через «; » (normalizeApiError) */
    protected readonly saveErrors = computed(() =>
        (this.submit.saveError() ?? '').split('; ').filter(Boolean),
    );

    protected readonly form = this.fb.group({
        rows: this.fb.array<RangeRowForm>([]),
    });

    /**
     * Секции, по которым построены строки формы: шаблон и расчёт модулей идут по ним,
     * а не по orderedSections() напрямую. Иначе в момент между приходом нового скелета
     * и пересборкой FormArray шаблон ссылался на строку, которой ещё нет
     * («Cannot find control with path: 'rows -> 0'»).
     */
    protected readonly rowSections = signal<readonly CourseSkeletonSection[]>([]);

    /** Секции в порядке номеров модулей — строки формы идут в том же порядке */
    protected readonly orderedSections = computed(() =>
        [...this.sections()].sort((a, b) => a.orderIndex - b.orderIndex),
    );

    private readonly rowValues = toSignal(
        this.form.valueChanges.pipe(
            startWith(null),
            map((): RangeRowValue[] => this.form.controls.rows.getRawValue()),
        ),
        { initialValue: [] as RangeRowValue[] },
    );

    /** Модули из заполненных строк; строка с одной границей — ошибка формы */
    private readonly drafts = computed(() => {
        const sections = this.rowSections();
        const drafts: ModuleRangeDraft[] = [];
        const incomplete: string[] = [];

        this.rowValues().forEach((row, index) => {
            const section = sections[index];
            if (!section) return;
            const from = toNumber(row.from);
            const to = toNumber(row.to);
            if (from === null && to === null) return;
            if (from === null || to === null) {
                incomplete.push(
                    this.translate('courseAdmin.ranges.incomplete', {
                        number: formatModuleNumber(section.orderIndex),
                    }),
                );
                return;
            }
            drafts.push({
                sectionId: section.id,
                title: section.title,
                orderIndex: section.orderIndex,
                lessonFrom: from,
                lessonTo: to,
            });
        });

        return { drafts, incomplete };
    });

    protected readonly problems = computed(() => {
        const { drafts, incomplete } = this.drafts();
        if (incomplete.length > 0) return incomplete;
        if (drafts.length === 0) return [this.translate('courseAdmin.ranges.required')];
        const coverUpTo = this.maxLessonNumber();
        return findModuleRangeProblems(
            drafts,
            this.translate,
            coverUpTo === null ? {} : { coverUpTo },
        );
    });

    protected readonly canSave = computed(() => this.problems().length === 0 && !this.isMutating());

    constructor() {
        effect(() => {
            if (!this.isOpen()) return;
            const sections = this.orderedSections();
            untracked(() => this.fill(sections));
        });
    }

    protected moduleNumber(section: CourseSkeletonSection): string {
        return formatModuleNumber(section.orderIndex);
    }

    protected onModalOpenChange(open: boolean): void {
        this.submit.reset();
        this.isOpenChange.emit(open);
    }

    protected close(): void {
        this.onModalOpenChange(false);
    }

    protected submitRanges(): void {
        if (!this.canSave()) return;
        this.submit.begin();
        this.save.emit({
            modules: this.drafts().drafts.map(({ sectionId, lessonFrom, lessonTo }) => ({
                sectionId,
                lessonFrom,
                lessonTo,
            })),
        });
    }

    private createRow(section: CourseSkeletonSection): RangeRowForm {
        const asText = (value: number | null): string => (value === null ? '' : String(value));
        return this.fb.group({
            from: this.fb.control(asText(section.lessonFrom)),
            to: this.fb.control(asText(section.lessonTo)),
        });
    }

    private fill(sections: readonly CourseSkeletonSection[]): void {
        const rows = this.form.controls.rows;
        rows.clear({ emitEvent: false });
        sections.forEach((section) => rows.push(this.createRow(section), { emitEvent: false }));
        this.rowSections.set(sections);
        this.form.updateValueAndValidity();
    }
}

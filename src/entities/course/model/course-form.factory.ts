import { FormGroup, NonNullableFormBuilder, Validators } from '@angular/forms';

import {
    COURSE_DESCRIPTION_MAX_LENGTH,
    LESSON_LIMITS,
    LessonEntity,
    SLUG_PATTERN,
    TITLE_MAX_LENGTH,
} from '@shared/api/contracts';
import { parseCoursePrice } from '@shared/lib/course-price';

import { CourseFormModel, LessonFormModel } from './course-form.types';

/** В форме минимум строже бекенда (@IsNotEmpty): однобуквенное название курса — почти всегда опечатка */
const COURSE_TITLE_MIN_LENGTH = 3;

/**
 * Зеркало manage-course.dto.ts.
 * B6: БЫЛО `/^[a-z0-9-]+$/` — пропускал «-abc-» и «a--b» (бекенд отвечал 400) и запрещал «_»,
 * который бекенд разрешает. СТАЛО: SLUG_PATTERN из контракта, один на курс, секцию и статью.
 */
export function createInitialCourseForm(fb: NonNullableFormBuilder): FormGroup<CourseFormModel> {
    return fb.group<CourseFormModel>({
        title: fb.control('', [
            Validators.required,
            Validators.minLength(COURSE_TITLE_MIN_LENGTH),
            Validators.maxLength(TITLE_MAX_LENGTH),
        ]),
        slug: fb.control('', [
            Validators.required,
            Validators.maxLength(TITLE_MAX_LENGTH),
            Validators.pattern(SLUG_PATTERN),
        ]),
        description: fb.control('', [
            Validators.required,
            Validators.maxLength(COURSE_DESCRIPTION_MAX_LENGTH),
        ]),
        priceRub: fb.control('0', [
            Validators.required,
            (control) => (parseCoursePrice(control.value) === null ? { pattern: true } : null),
        ]),
        isPublished: fb.control(false),
    });
}

/** Зеркало manage-lesson.dto.ts (кроме sequenceOrder: в UI нумерация с 1) */
export function createLessonForm(
    fb: NonNullableFormBuilder,
    initialData?: Partial<LessonEntity>,
): FormGroup<LessonFormModel> {
    return fb.group<LessonFormModel>({
        id: fb.control(initialData?.id ?? null),
        sequenceOrder: fb.control(initialData?.sequenceOrder ?? 1, [
            Validators.required,
            Validators.min(1),
        ]),
        title: fb.control(initialData?.title ?? '', [
            Validators.required,
            Validators.maxLength(LESSON_LIMITS.TITLE),
        ]),
        description: fb.control(initialData?.description ?? '', [
            Validators.maxLength(LESSON_LIMITS.DESCRIPTION),
        ]),
        videoUrl: fb.control(initialData?.videoUrl ?? ''),
        durationSeconds: fb.control(initialData?.durationSeconds ?? 0, [Validators.min(0)]),
        isFree: fb.control(initialData?.isFree ?? false),
        hasCodeEditor: fb.control(initialData?.hasCodeEditor ?? false),
    });
}

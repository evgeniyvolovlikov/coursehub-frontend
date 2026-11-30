import { describe, expect, it } from 'vitest';

import {
    findNearestReadyLesson,
    findNextReadyLesson,
    isLessonReady,
    isModuleInDevelopment,
} from './lesson-readiness';

const lesson = (id: string, isReady: boolean): { id: string; isReady: boolean } => ({
    id,
    isReady,
});
const lessons = [lesson('1', true), lesson('2', false), lesson('3', false), lesson('4', true)];

describe('lesson-readiness', () => {
    it('текстовый урок готов без видео, пустой текст не считается материалом', () => {
        expect(
            isLessonReady(null, { type: 'TEXT', data: { format: 'MARKDOWN', content: 'Текст' } }),
        ).toBe(true);
        expect(
            isLessonReady(null, { type: 'TEXT', data: { format: 'MARKDOWN', content: '   ' } }),
        ).toBe(false);
        expect(isLessonReady('https://example.com/video')).toBe(true);
        expect(isLessonReady(null)).toBe(false);
    });

    it('модуль в разработке, пока нет ни одного готового урока', () => {
        expect(isModuleInDevelopment([lesson('1', false), lesson('2', false)])).toBe(true);
        expect(isModuleInDevelopment([])).toBe(true);
        expect(isModuleInDevelopment([lesson('1', false), lesson('2', true)])).toBe(false);
    });

    it('следующий готовый урок пропускает неготовые', () => {
        expect(findNextReadyLesson(lessons, '1')?.id).toBe('4');
        expect(findNextReadyLesson(lessons, '4')).toBeNull();
        expect(findNextReadyLesson(lessons, null)?.id).toBe('1');
    });

    it('с неготового урока: вперёд, а если впереди пусто — первый готовый', () => {
        expect(findNearestReadyLesson(lessons, '2')?.id).toBe('4');
        const tail = [lesson('1', true), lesson('2', false)];
        expect(findNearestReadyLesson(tail, '2')?.id).toBe('1');
        expect(findNearestReadyLesson([lesson('1', false)], '1')).toBeNull();
    });
});

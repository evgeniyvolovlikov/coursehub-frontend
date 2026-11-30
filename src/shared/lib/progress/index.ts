/**
 * Отметки «просмотрено»: вошедший — на сервере, гость — в браузере с переносом в аккаунт
 * после входа.
 */
export {
    LessonProgressService,
    PROGRESS_SESSION,
    type ProgressLesson,
    legacyLessonId,
} from './lesson-progress.service';
export { LessonProgressStorage } from './lesson-progress.storage';

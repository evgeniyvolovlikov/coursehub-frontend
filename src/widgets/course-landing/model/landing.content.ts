/**
 * Структура лендинга, одинаковая для всех языков: якоря, порядок и иконки блоков,
 * размеры модулей, ссылки. Тексты — в словарях model/i18n/landing.<lang>.ts.
 *
 * Количество уроков и часов НЕ хардкодится: считается из PROGRAM_STRUCTURE (COURSE_TOTALS),
 * поэтому цифры в hero, программе и FAQ не разъедутся ни в одном языке.
 *
 * ⚠️ МОК: длительность уроков и плейсхолдеры в [квадратных скобках] в словарях — заменить перед запуском.
 */
import { FEATURES } from '@shared/config/features.config';
import { OPERATOR } from '@shared/config/legal.config';
import { RouteBuilder } from '@shared/config/routes.config';

import type {
    BenefitId,
    ComparisonId,
    ContentId,
    FlowId,
    FooterLinkId,
    IconSlot,
    NavId,
    PhaseShape,
} from './landing.types';

/** id секций — для якорей в шапке и CTA (fragment в routerLink) */
export const LANDING_ANCHORS = {
    top: 'top',
    audience: 'audience',
    inside: 'inside',
    program: 'program',
    portfolio: 'portfolio',
    reviews: 'reviews',
    price: 'price',
    faq: 'faq',
} as const;

export const LANDING_NAV: readonly { readonly id: NavId; readonly fragment: string }[] = [
    { id: 'inside', fragment: LANDING_ANCHORS.inside },
    { id: 'program', fragment: LANDING_ANCHORS.audience },
    { id: 'faq', fragment: LANDING_ANCHORS.faq },
];

export const DEMO_LANDING_NAV: typeof LANDING_NAV = [
    { id: 'inside', fragment: LANDING_ANCHORS.inside },
    { id: 'program', fragment: LANDING_ANCHORS.program },
    { id: 'portfolio', fragment: LANDING_ANCHORS.portfolio },
    { id: 'faq', fragment: LANDING_ANCHORS.faq },
];

/** Нейтральная заглушка автора для собственного сайта. */
export const LANDING_AUTHOR_AVATAR = '/icons/person-fill.svg';

/* ---------- Резервный пример программы ---------- */

export const PROGRAM_STRUCTURE: readonly PhaseShape[] = [
    {
        id: 'foundation',
        modules: [
            { num: '01', lessons: 2, hours: 1 / 6 },
            { num: '02', lessons: 2, hours: 1 / 6 },
        ],
    },
];

const ALL_MODULES = PROGRAM_STRUCTURE.flatMap((phase) => phase.modules);

export const COURSE_TOTALS = {
    modules: ALL_MODULES.length,
    lessons: ALL_MODULES.reduce((sum, m) => sum + m.lessons, 0),
    hours: ALL_MODULES.reduce((sum, m) => sum + m.hours, 0),
} as const;

/** Число уникальных статей в демонстрационной фикстуре. */
export const COURSE_ARTICLES_TOTAL = 5;

/* ---------- Hero: граф сигналов ---------- */

export interface GraphNode {
    /** Координаты на единичной сфере: умножаются на радиус в CSS (--r) */
    readonly x: number;
    readonly y: number;
    readonly z: number;
    /** «Горячий» узел — крупнее, другого цвета и пульсирует */
    readonly hot: boolean;
}

const GRAPH_NODE_COUNT = 140;
/** Каждый N-й узел — «горячий» */
const GRAPH_HOT_STEP = 11;
/** Золотой угол: точки сферы Фибоначчи ложатся равномерно, без полюсов-сгустков */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const round = (value: number): number => Math.round(value * 1e4) / 1e4;

/**
 * Узлы считаются один раз при загрузке модуля и детерминированы: сервер и браузер
 * рисуют одну и ту же разметку — гидратации нечего расходиться.
 */
export const HERO_GRAPH_NODES: readonly GraphNode[] = Array.from(
    { length: GRAPH_NODE_COUNT },
    (_, i) => {
        const y = 1 - (i / (GRAPH_NODE_COUNT - 1)) * 2;
        const ring = Math.sqrt(1 - y * y);
        const phi = i * GOLDEN_ANGLE;
        return {
            x: round(Math.cos(phi) * ring),
            y: round(y),
            z: round(Math.sin(phi) * ring),
            hot: i % GRAPH_HOT_STEP === 0,
        };
    },
);

/** Орбиты вокруг сферы: поворот вокруг вертикальной оси */
export const HERO_GRAPH_ORBITS: readonly string[] = ['0deg', '60deg', '120deg'];

/** Нейтральные обозначения сущностей платформы. */
export const HERO_GRAPH_LABELS: readonly {
    readonly text: string;
    readonly position: 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';
    readonly accent: boolean;
}[] = [
    { text: 'Course', position: 'top-start', accent: false },
    { text: 'Creator', position: 'top-end', accent: true },
    { text: 'Lesson', position: 'bottom-start', accent: false },
    { text: 'Material', position: 'bottom-end', accent: false },
];

/* ---------- Порядок и иконки блоков ---------- */

export const BENEFITS: readonly IconSlot<BenefitId>[] = [
    { id: 'short', icon: 'clock' },
    { id: 'code', icon: 'file-code' },
    { id: 'pace', icon: 'speedometer' },
    { id: 'practice', icon: 'list-check' },
    { id: 'devices', icon: 'smartphone' },
    { id: 'updates', icon: 'arrow-rotate-left' },
];

export const COMPARISON: readonly ComparisonId[] = [
    'structure',
    'code',
    'version',
    'practice',
    'result',
];

export const COURSE_CONTENTS: readonly IconSlot<ContentId>[] = [
    { id: 'videos', icon: 'video' },
    { id: 'hours', icon: 'clock' },
    { id: 'code', icon: 'file-code' },
    { id: 'notes', icon: 'file-text' },
    { id: 'tasks', icon: 'list-check' },
    { id: 'project', icon: 'monitor' },
    // Сертификаты выключены на старте (FEATURES.certificates) — вместо них справочник статей,
    // чтобы сетка «Что внутри» осталась 4 × 2 и не обещала того, чего на сайте нет
    FEATURES.certificates
        ? { id: 'certificate', icon: 'graduation-cap' }
        : { id: 'reference', icon: 'book-open' },
    { id: 'resume', icon: 'circle-play' },
];

export const LESSON_FLOW: readonly IconSlot<FlowId>[] = [
    { id: 'watch', icon: 'play-fill' },
    { id: 'repeat', icon: 'code' },
    { id: 'solve', icon: 'list-check' },
    { id: 'compare', icon: 'circle-check' },
];

/* ---------- Портфолио ---------- */

/** Названия технологий не переводятся */
export const PORTFOLIO_STACK: readonly string[] = [
    'Angular 22',
    'Signals',
    'RxJS',
    'NgRx SignalStore',
    'Reactive Forms',
    'Zod',
    'Transloco',
    'Vitest',
    'Playwright',
    'Storybook',
    'SSR',
    'Docker',
];

/** route — страница сайта (routerLink), href — внешний адрес (почта); задаётся одно из двух */
export interface FooterLink {
    readonly id: FooterLinkId;
    readonly route?: string;
    readonly href?: string;
}

/** Документы — страницы /legal/*; почта — из OPERATOR (shared/config/legal.config) */
export const FOOTER_LINKS: readonly FooterLink[] = [
    { id: 'terms', route: RouteBuilder.LEGAL('terms') },
    { id: 'privacy', route: RouteBuilder.LEGAL('privacy') },
    { id: 'cookies', route: RouteBuilder.LEGAL('cookies') },
    { id: 'contacts', href: `mailto:${OPERATOR.email}` },
];

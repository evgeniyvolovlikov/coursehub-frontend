import type { IconName } from '@shared/ui/icon';

/* ---------- Структура страницы: одинакова для всех языков ---------- */

export type ProgramPhaseId = 'foundation' | 'data' | 'architecture' | 'production';

/** «00»…«15» — строка, чтобы не терять ведущий ноль; union — чтобы словарь не забыл модуль */
export type ModuleNum =
    | '00'
    | '01'
    | '02'
    | '03'
    | '04'
    | '05'
    | '06'
    | '07'
    | '08'
    | '09'
    | '10'
    | '11'
    | '12'
    | '13'
    | '14'
    | '15';

export interface ModuleShape {
    readonly num: ModuleNum;
    readonly lessons: number;
    readonly hours: number;
}

export interface PhaseShape {
    readonly id: ProgramPhaseId;
    readonly modules: readonly ModuleShape[];
}

export type NavId = 'inside' | 'program' | 'portfolio' | 'faq';
export type BenefitId = 'short' | 'code' | 'pace' | 'practice' | 'devices' | 'updates';
export type ComparisonId = 'structure' | 'code' | 'version' | 'practice' | 'result';
export type ContentId =
    | 'videos'
    | 'hours'
    | 'code'
    | 'notes'
    | 'tasks'
    | 'project'
    | 'certificate'
    | 'reference'
    | 'resume';
export type FlowId = 'watch' | 'repeat' | 'solve' | 'compare';
export type FooterLinkId = 'terms' | 'privacy' | 'cookies' | 'contacts';

/** Элемент списка с иконкой: иконка — в структуре, текст — в словаре по id */
export interface IconSlot<Id extends string> {
    readonly id: Id;
    readonly icon: IconName;
}

/* ---------- Словарь: всё, что меняется при смене языка ---------- */

export interface TitleText {
    readonly title: string;
    readonly text: string;
}

export interface LandingStat {
    readonly value: string;
    readonly label: string;
}

export interface AudienceSegment {
    /** Короткий тег сегмента, рисуется моно-шрифтом как «<audience-1>» */
    readonly tag: string;
    readonly title: string;
    /** «Сейчас» — боли сегмента */
    readonly pains: readonly string[];
    /** «После курса» — результат */
    readonly outcome: string;
}

export interface NotForItem {
    readonly title: string;
    readonly note: string;
}

export interface ComparisonRow {
    readonly criterion: string;
    readonly typical: string;
    readonly ours: string;
}

export interface FaqItem {
    readonly question: string;
    readonly answer: string;
}

export interface PortfolioArtifact {
    readonly value: string;
    readonly label: string;
}

export interface MockStudio {
    readonly title: string;
    readonly meta: string;
    readonly price: string;
}

export interface SectionCopy {
    readonly heading: string;
    readonly lead: string;
}

/**
 * Полный текст лендинга на одном языке.
 * Record<Id, …> вместо массивов там, где у пункта есть иконка или место в структуре:
 * если в переводе забыть пункт, TypeScript не соберёт проект.
 */
export interface LandingDictionary {
    readonly common: {
        readonly startFree: string;
        readonly viewProgram: string;
    };

    readonly header: {
        readonly navLabel: string;
        readonly nav: Readonly<Record<NavId, string>>;
    };

    readonly hero: {
        /** Строка над заголовком: краткое описание курса */
        readonly chip: string;
        /**
         * Заголовок делится на три части: середина подсвечивается акцентом.
         * Пробелы на стыках — внутри строк: в китайском перед «：» пробела нет.
         */
        readonly titleStart: string;
        readonly titleAccent: string;
        readonly titleEnd: string;
        readonly subtitle: string;
        /** Главная кнопка: ведёт на первый урок курса */
        readonly primaryCta: string;
        readonly micro: string;
        readonly author: {
            readonly label: string;
            readonly name: string;
            readonly role: string;
        };
        readonly graph: {
            /** Описание декоративного графа сигналов для скринридера */
            readonly ariaLabel: string;
        };
        readonly stats: readonly LandingStat[];
    };

    readonly benefits: SectionCopy & {
        readonly items: Readonly<Record<BenefitId, TitleText>>;
        readonly table: {
            readonly regionLabel: string;
            readonly caption: string;
            readonly criterion: string;
            readonly typical: string;
            readonly ours: string;
            readonly rows: Readonly<Record<ComparisonId, ComparisonRow>>;
        };
    };

    readonly inside: SectionCopy & {
        readonly contents: Readonly<Record<ContentId, TitleText>>;
        readonly flowTitle: string;
        readonly flow: Readonly<Record<FlowId, TitleText>>;
    };

    readonly program: SectionCopy & {
        readonly summary: readonly string[];
        readonly tabsLabel: string;
        readonly inProject: string;
        /** «14 уроков · 5 ч» — функция, потому что формы множественного числа у языков разные */
        readonly moduleMeta: (lessons: number, hours: number) => string;
        readonly phases: Readonly<
            Record<ProgramPhaseId, { readonly label: string; readonly range: string } & TitleText>
        >;
        readonly modules: Readonly<
            Record<
                ModuleNum,
                {
                    readonly title: string;
                    readonly topics: readonly string[];
                    readonly project: string;
                }
            >
        >;
    };

    readonly audience: SectionCopy & {
        readonly now: string;
        readonly after: string;
        readonly segments: readonly AudienceSegment[];
    };

    readonly notFor: SectionCopy & {
        readonly items: readonly NotForItem[];
        readonly checklistTitle: string;
        readonly checklist: readonly string[];
        readonly ctaText: string;
        readonly ctaButton: string;
    };

    readonly portfolio: SectionCopy & {
        readonly mock: {
            readonly ariaLabel: string;
            readonly nav: readonly string[];
            readonly heading: string;
            readonly filter: string;
            readonly studios: readonly MockStudio[];
        };
        readonly title: string;
        readonly description: string;
        readonly stackLabel: string;
        readonly features: readonly string[];
        readonly resumeTitle: string;
        readonly resume: readonly string[];
        readonly artifacts: readonly PortfolioArtifact[];
    };

    readonly faq: SectionCopy & {
        readonly items: readonly FaqItem[];
    };

    readonly cta: {
        readonly title: string;
        readonly lead: string;
    };

    readonly floating: {
        /** Доступное имя и подсказка кнопки «Наверх» */
        readonly scrollTop: string;
        /** aria-label группы плавающих кнопок */
        readonly groupLabel: string;
    };

    readonly footer: {
        readonly navLabel: string;
        readonly owner: string;
        readonly links: Readonly<Record<FooterLinkId, string>>;
    };
}

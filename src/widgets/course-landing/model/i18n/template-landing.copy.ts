import type { DemoSiteCopy } from '@shared/config/demo-site-content.store';
import type { Lang } from '@shared/i18n';

import type { ComparisonRow, LandingDictionary, ModuleNum } from '../landing.types';

type TemplateCopy = Pick<
    LandingDictionary,
    'common' | 'header' | 'hero' | 'inside' | 'audience' | 'faq' | 'cta'
> & {
    benefits: Pick<LandingDictionary['benefits'], 'heading' | 'lead' | 'items'>;
    portfolio: Pick<
        LandingDictionary['portfolio'],
        'heading' | 'lead' | 'title' | 'description' | 'features'
    >;
    program: Pick<LandingDictionary['program'], 'heading' | 'lead' | 'summary'>;
};

/** Содержимое заготовки, отдельно от представления и прежней программы обучения. */
const COPY: Readonly<Record<Lang, TemplateCopy>> = {
    ru: {
        common: { startFree: 'Открыть страницу курса', viewProgram: 'Программа обучения' },
        header: {
            navLabel: 'О курсе',
            nav: { inside: 'О курсе', program: 'Программа', portfolio: 'Об авторе', faq: 'FAQ' },
        },
        hero: {
            chip: 'ВАШ ОНЛАЙН-КУРС',
            titleStart: 'Название ',
            titleAccent: 'вашего курса',
            titleEnd: '',
            subtitle: 'Здесь будет описание курса, его ценность и результат обучения.',
            primaryCta: 'Посмотреть обучение',
            micro: 'Шаблон сайта · все уроки открыты для демонстрации',
            author: { label: '', name: '', role: '' },
            graph: { ariaLabel: '' },
            stats: [],
        },
        benefits: {
            heading: 'Преимущества вашего курса',
            lead: 'Здесь будут причины выбрать ваш образовательный продукт.',
            items: {
                short: { title: 'Преимущество 1', text: 'Описание преимущества' },
                code: { title: 'Преимущество 2', text: 'Описание преимущества' },
                pace: { title: 'Преимущество 3', text: 'Описание преимущества' },
                practice: { title: 'Преимущество 4', text: 'Описание преимущества' },
                devices: { title: 'Преимущество 5', text: 'Описание преимущества' },
                updates: { title: 'Преимущество 6', text: 'Описание преимущества' },
            },
        },
        inside: {
            heading: 'Что входит в курс',
            lead: 'Здесь будет описание формата обучения и учебных материалов.',
            contents: {
                videos: { title: 'Видеоуроки', text: 'Здесь будут ваши видеоуроки.' },
                hours: { title: 'Длительность', text: 'Укажите длительность уроков.' },
                code: { title: 'Программа', text: 'Здесь будет учебная программа.' },
                notes: { title: 'Конспекты', text: 'Здесь будут ваши текстовые материалы.' },
                tasks: { title: 'Задания', text: 'Здесь будут практические задания.' },
                project: { title: 'Материалы', text: 'Здесь будут дополнительные ресурсы.' },
                certificate: { title: 'Сертификат', text: 'Дополнительная возможность платформы.' },
                reference: { title: 'Справочник', text: 'Здесь будут связанные статьи.' },
                resume: { title: 'Прогресс', text: 'Отмечайте пройденные уроки.' },
            },
            flowTitle: 'Как проходит обучение',
            flow: {
                watch: { title: 'Посмотрите урок', text: 'Изучите материал урока.' },
                repeat: { title: 'Повторите', text: 'Закрепите изученное.' },
                solve: { title: 'Выполните задание', text: 'Примените знания на практике.' },
                compare: { title: 'Проверьте результат', text: 'Отметьте урок пройденным.' },
            },
        },
        audience: {
            heading: 'Для кого ваш курс',
            lead: 'Здесь будет описание целевой аудитории.',
            now: 'Задачи',
            after: 'Результат:',
            segments: [
                {
                    tag: 'audience-1',
                    title: 'Аудитория 1',
                    pains: ['Описание потребности ученика.'],
                    outcome: 'Здесь будет результат обучения.',
                },
                {
                    tag: 'audience-2',
                    title: 'Аудитория 2',
                    pains: ['Описание потребности ученика.'],
                    outcome: 'Здесь будет результат обучения.',
                },
                {
                    tag: 'audience-3',
                    title: 'Аудитория 3',
                    pains: ['Описание потребности ученика.'],
                    outcome: 'Здесь будет результат обучения.',
                },
            ],
        },
        portfolio: {
            heading: 'Об авторе курса',
            lead: 'Здесь будет информация об авторе.',
            title: 'Имя автора',
            description: 'Здесь будет ваша биография и описание экспертности.',
            features: [
                'Профессиональный опыт',
                'Образование и квалификация',
                'Достижения и проекты',
            ],
        },
        program: {
            heading: 'Программа обучения',
            lead: 'Здесь отображается фактическая структура демонстрационного курса.',
            summary: [],
        },
        faq: {
            heading: 'Частые вопросы',
            lead: 'Здесь будут ответы на вопросы ваших учеников.',
            items: [
                {
                    question: 'Как проходит обучение?',
                    answer: 'Здесь будет описание формата курса.',
                },
                {
                    question: 'Что входит в стоимость?',
                    answer: 'Здесь будет описание условий доступа.',
                },
                {
                    question: 'Как получить доступ?',
                    answer: 'Все уроки открыты для просмотра. Вход нужен для демонстрации личного кабинета.',
                },
            ],
        },
        cta: {
            title: 'Стоимость вашего курса',
            lead: 'Здесь будут стоимость и условия доступа вашего сайта. Это только заготовка.',
        },
    },
    en: {
        common: { startFree: 'Open course page', viewProgram: 'Curriculum' },
        header: {
            navLabel: 'About the course',
            nav: {
                inside: 'About the course',
                program: 'Curriculum',
                portfolio: 'About the author',
                faq: 'FAQ',
            },
        },
        hero: {
            chip: 'YOUR ONLINE COURSE',
            titleStart: 'Your ',
            titleAccent: 'course title',
            titleEnd: '',
            subtitle: 'Your course description, value proposition and learning outcomes go here.',
            primaryCta: 'Explore learning',
            micro: 'Website template · all lessons are open for preview',
            author: { label: '', name: '', role: '' },
            graph: { ariaLabel: '' },
            stats: [],
        },
        benefits: {
            heading: 'Your course benefits',
            lead: 'Add the reasons to choose your course here.',
            items: {
                short: { title: 'Benefit 1', text: 'Benefit description' },
                code: { title: 'Benefit 2', text: 'Benefit description' },
                pace: { title: 'Benefit 3', text: 'Benefit description' },
                practice: { title: 'Benefit 4', text: 'Benefit description' },
                devices: { title: 'Benefit 5', text: 'Benefit description' },
                updates: { title: 'Benefit 6', text: 'Benefit description' },
            },
        },
        inside: {
            heading: "What's included",
            lead: 'Describe the learning format and resources here.',
            contents: {
                videos: { title: 'Video lessons', text: 'Your lesson videos go here.' },
                hours: { title: 'Duration', text: 'Set the lesson duration.' },
                code: { title: 'Curriculum', text: 'Your curriculum goes here.' },
                notes: { title: 'Notes', text: 'Your text materials go here.' },
                tasks: { title: 'Assignments', text: 'Your practice tasks go here.' },
                project: { title: 'Materials', text: 'Your additional resources go here.' },
                certificate: { title: 'Certificate', text: 'An optional platform feature.' },
                reference: { title: 'Reference', text: 'Your related articles go here.' },
                resume: { title: 'Progress', text: 'Mark completed lessons.' },
            },
            flowTitle: 'How learning works',
            flow: {
                watch: { title: 'Watch the lesson', text: 'Study the lesson.' },
                repeat: { title: 'Practice', text: 'Reinforce your knowledge.' },
                solve: { title: 'Complete the task', text: 'Apply your knowledge.' },
                compare: { title: 'Check the result', text: 'Mark the lesson complete.' },
            },
        },
        audience: {
            heading: 'Who your course is for',
            lead: 'Describe your target audience here.',
            now: 'Needs',
            after: 'Outcome:',
            segments: [
                {
                    tag: 'audience-1',
                    title: 'Audience 1',
                    pains: ["Describe a learner's needs."],
                    outcome: 'Describe the learning outcome here.',
                },
                {
                    tag: 'audience-2',
                    title: 'Audience 2',
                    pains: ["Describe a learner's needs."],
                    outcome: 'Describe the learning outcome here.',
                },
                {
                    tag: 'audience-3',
                    title: 'Audience 3',
                    pains: ["Describe a learner's needs."],
                    outcome: 'Describe the learning outcome here.',
                },
            ],
        },
        portfolio: {
            heading: 'About the course author',
            lead: 'Add your author information here.',
            title: 'Author name',
            description: 'Your biography and expertise go here.',
            features: [
                'Professional experience',
                'Education and qualifications',
                'Achievements and projects',
            ],
        },
        program: {
            heading: 'Curriculum',
            lead: 'The actual structure of the demo course is displayed here.',
            summary: [],
        },
        faq: {
            heading: 'Frequently asked questions',
            lead: "Your learners' questions and answers go here.",
            items: [
                { question: 'How does learning work?', answer: 'Describe the course format here.' },
                {
                    question: 'What is included in the price?',
                    answer: 'Describe the access terms here.',
                },
                {
                    question: 'How do I get access?',
                    answer: 'All lessons are open for preview. Sign in to explore the account.',
                },
            ],
        },
        cta: {
            title: 'Your course price',
            lead: 'Your pricing and access terms go here. This is a placeholder.',
        },
    },
    zh: {
        common: { startFree: '打开课程页面', viewProgram: '课程大纲' },
        header: {
            navLabel: '关于课程',
            nav: {
                inside: '关于课程',
                program: '课程大纲',
                portfolio: '关于作者',
                faq: '常见问题',
            },
        },
        hero: {
            chip: '您的在线课程',
            titleStart: '您的',
            titleAccent: '课程名称',
            titleEnd: '',
            subtitle: '在此填写课程介绍、价值和学习成果。',
            primaryCta: '查看学习页面',
            micro: '网站模板 · 所有课时均可预览',
            author: { label: '', name: '', role: '' },
            graph: { ariaLabel: '' },
            stats: [],
        },
        benefits: {
            heading: '课程优势',
            lead: '在此填写选择您的课程的理由。',
            items: {
                short: { title: '优势 1', text: '优势说明' },
                code: { title: '优势 2', text: '优势说明' },
                pace: { title: '优势 3', text: '优势说明' },
                practice: { title: '优势 4', text: '优势说明' },
                devices: { title: '优势 5', text: '优势说明' },
                updates: { title: '优势 6', text: '优势说明' },
            },
        },
        inside: {
            heading: '课程包含内容',
            lead: '在此介绍学习方式和学习资料。',
            contents: {
                videos: { title: '视频课时', text: '在此放置您的视频课时。' },
                hours: { title: '时长', text: '设置课时时长。' },
                code: { title: '课程大纲', text: '在此填写课程大纲。' },
                notes: { title: '笔记', text: '在此放置文字资料。' },
                tasks: { title: '作业', text: '在此放置练习作业。' },
                project: { title: '材料', text: '在此放置其他资料。' },
                certificate: { title: '证书', text: '平台的可选功能。' },
                reference: { title: '参考资料', text: '在此放置相关文章。' },
                resume: { title: '进度', text: '标记已完成课时。' },
            },
            flowTitle: '学习流程',
            flow: {
                watch: { title: '观看课时', text: '学习课时内容。' },
                repeat: { title: '复习', text: '巩固知识。' },
                solve: { title: '完成作业', text: '实践所学知识。' },
                compare: { title: '检查结果', text: '标记课时已完成。' },
            },
        },
        audience: {
            heading: '适合哪些学员',
            lead: '在此介绍目标学员。',
            now: '需求',
            after: '成果：',
            segments: [
                {
                    tag: 'audience-1',
                    title: '学员群体 1',
                    pains: ['描述学员的需求。'],
                    outcome: '在此描述学习成果。',
                },
                {
                    tag: 'audience-2',
                    title: '学员群体 2',
                    pains: ['描述学员的需求。'],
                    outcome: '在此描述学习成果。',
                },
                {
                    tag: 'audience-3',
                    title: '学员群体 3',
                    pains: ['描述学员的需求。'],
                    outcome: '在此描述学习成果。',
                },
            ],
        },
        portfolio: {
            heading: '关于课程作者',
            lead: '在此介绍作者。',
            title: '作者姓名',
            description: '在此填写个人简介和专业经验。',
            features: ['专业经验', '教育背景和资质', '成就与项目'],
        },
        program: {
            heading: '课程大纲',
            lead: '此处展示演示课程的实际结构。',
            summary: [],
        },
        faq: {
            heading: '常见问题',
            lead: '在此填写学员的常见问题和答案。',
            items: [
                { question: '如何学习？', answer: '在此介绍课程形式。' },
                { question: '费用包含什么？', answer: '在此介绍访问条件。' },
                {
                    question: '如何获得访问权限？',
                    answer: '所有课时均可预览。登录后可体验个人账户。',
                },
            ],
        },
        cta: { title: '您的课程价格', lead: '在此填写价格和访问条件。此处仅为占位内容。' },
    },
};

function lessonLabel(lang: Lang, lessons: number): string {
    if (lang === 'zh') return '课时';
    if (lang === 'en') return lessons === 1 ? 'lesson' : 'lessons';

    switch (new Intl.PluralRules('ru').select(lessons)) {
        case 'one':
            return 'урок';
        case 'few':
            return 'урока';
        default:
            return 'уроков';
    }
}

function formatProgramMeta(lang: Lang, lessons: number, hours: number): string {
    const units = {
        ru: { hour: 'ч', minute: 'мин' },
        en: { hour: 'h', minute: 'min' },
        zh: { hour: '小时', minute: '分钟' },
    }[lang];
    const totalMinutes = Math.round(hours * 60);
    const wholeHours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const duration = [
        ...(wholeHours > 0 ? [`${wholeHours} ${units.hour}`] : []),
        ...(minutes > 0 || wholeHours === 0 ? [`${minutes} ${units.minute}`] : []),
    ].join(' ');

    return `${lessons} ${lessonLabel(lang, lessons)} · ${duration}`;
}

/** Нейтральная основа словаря: исходные материалы других курсов не используются. */
export function createTemplateDictionary(lang: Lang): LandingDictionary {
    const copy = COPY[lang];
    const labels = {
        ru: {
            module: 'Раздел',
            criterion: 'Критерий',
            typical: 'Другой формат',
            ours: 'Ваш курс',
            conditions: 'Условия обучения',
            checklist: 'Перед началом',
            result: 'Результат',
            stack: 'Инструменты',
            search: 'Поиск',
            navigation: 'Навигация',
            contacts: 'Контакты',
            legal: 'Документы и контакты',
            terms: 'Пользовательское соглашение',
            privacy: 'Обработка персональных данных',
            top: 'Наверх',
            actions: 'Быстрые действия',
        },
        en: {
            module: 'Section',
            criterion: 'Criterion',
            typical: 'Other format',
            ours: 'Your course',
            conditions: 'Learning requirements',
            checklist: 'Before you start',
            result: 'Outcome',
            stack: 'Tools',
            search: 'Search',
            navigation: 'Navigation',
            contacts: 'Contacts',
            legal: 'Legal and contacts',
            terms: 'Terms of use',
            privacy: 'Privacy policy',
            top: 'Back to top',
            actions: 'Quick actions',
        },
        zh: {
            module: '章节',
            criterion: '比较项目',
            typical: '其他形式',
            ours: '您的课程',
            conditions: '学习要求',
            checklist: '开始之前',
            result: '学习成果',
            stack: '工具',
            search: '搜索',
            navigation: '导航',
            contacts: '联系我们',
            legal: '协议与联系方式',
            terms: '用户协议',
            privacy: '隐私政策',
            top: '返回顶部',
            actions: '快捷操作',
        },
    }[lang];
    const comparison = (criterion: string): ComparisonRow => ({
        criterion,
        typical: '—',
        ours: '—',
    });
    const module = (num: string): LandingDictionary['program']['modules'][ModuleNum] => ({
        title: `${labels.module} ${num}`,
        topics: [],
        project: '',
    });
    const phase = {
        label: copy.program.heading,
        range: '',
        title: copy.program.heading,
        text: copy.program.lead,
    };
    return {
        ...copy,
        benefits: {
            ...copy.benefits,
            table: {
                regionLabel: labels.criterion,
                caption: labels.criterion,
                criterion: labels.criterion,
                typical: labels.typical,
                ours: labels.ours,
                rows: {
                    structure: comparison(copy.program.heading),
                    code: comparison(copy.inside.contents.code.title),
                    version: comparison(copy.inside.contents.notes.title),
                    practice: comparison(copy.inside.contents.tasks.title),
                    result: comparison(labels.result),
                },
            },
        },
        program: {
            ...copy.program,
            tabsLabel: copy.program.heading,
            inProject: labels.result,
            moduleMeta: (lessons, hours) => formatProgramMeta(lang, lessons, hours),
            phases: {
                foundation: phase,
                data: phase,
                architecture: phase,
                production: phase,
            },
            modules: {
                '00': module('00'),
                '01': module('01'),
                '02': module('02'),
                '03': module('03'),
                '04': module('04'),
                '05': module('05'),
                '06': module('06'),
                '07': module('07'),
                '08': module('08'),
                '09': module('09'),
                '10': module('10'),
                '11': module('11'),
                '12': module('12'),
                '13': module('13'),
                '14': module('14'),
                '15': module('15'),
            },
        },
        notFor: {
            heading: labels.conditions,
            lead: copy.audience.lead,
            items: [],
            checklistTitle: labels.checklist,
            checklist: [],
            ctaText: copy.hero.subtitle,
            ctaButton: copy.hero.primaryCta,
        },
        portfolio: {
            ...copy.portfolio,
            mock: {
                ariaLabel: copy.portfolio.heading,
                nav: [labels.navigation],
                heading: copy.program.heading,
                filter: labels.search,
                studios: [],
            },
            stackLabel: labels.stack,
            resumeTitle: labels.result,
            resume: [],
            artifacts: [],
        },
        floating: { scrollTop: labels.top, groupLabel: labels.actions },
        footer: {
            navLabel: labels.legal,
            owner: 'CourseHub',
            links: {
                terms: labels.terms,
                privacy: labels.privacy,
                cookies: 'Cookie',
                contacts: labels.contacts,
            },
        },
    };
}

export function templateLandingCopy(
    base: LandingDictionary,
    lang: Lang,
    custom?: Readonly<DemoSiteCopy>,
): LandingDictionary {
    const copy = COPY[lang];
    return {
        ...base,
        ...copy,
        hero: {
            ...copy.hero,
            ...(custom?.title ? { titleStart: '', titleAccent: custom.title, titleEnd: '' } : {}),
            subtitle: custom?.subtitle || copy.hero.subtitle,
            primaryCta: custom?.primaryCta || copy.hero.primaryCta,
        },
        benefits: { ...base.benefits, ...copy.benefits },
        portfolio: {
            ...base.portfolio,
            ...copy.portfolio,
            title: custom?.author || copy.portfolio.title,
            description: custom?.biography || copy.portfolio.description,
        },
        program: { ...base.program, ...copy.program },
        faq: {
            ...copy.faq,
            items: copy.faq.items.map((item, index) =>
                index === 0
                    ? {
                          question: custom?.faqQuestion || item.question,
                          answer: custom?.faqAnswer || item.answer,
                      }
                    : item,
            ),
        },
    };
}

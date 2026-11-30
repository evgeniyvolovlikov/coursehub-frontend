import type { LandingDictionary } from '../landing.types';
import { createTemplateDictionary } from './template-landing.copy';

export const LANDING_EN: LandingDictionary = {
    ...createTemplateDictionary('en'),
    common: {
        startFree: 'Course catalog',
        viewProgram: 'How it works',
    },

    header: {
        navLabel: 'Page sections',
        nav: {
            inside: 'Features',
            program: 'Who it is for',
            portfolio: 'Project',
            faq: 'FAQ',
        },
    },

    hero: {
        chip: 'COURSE CREATION PLATFORM',
        titleStart: 'Create ',
        titleAccent: 'your own online courses',
        titleEnd: '',
        subtitle: 'One interface for preparing curricula, lessons and learning materials.',
        primaryCta: 'Course catalog',
        micro: 'Demo project · no real payments',
        author: {
            label: 'CourseHub',
            name: 'CourseHub',
            role: '',
        },
        graph: {
            ariaLabel: 'Graph connecting creators, courses, lessons and materials',
        },
        stats: [],
    },
};

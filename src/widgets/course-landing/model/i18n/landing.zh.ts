import type { LandingDictionary } from '../landing.types';
import { createTemplateDictionary } from './template-landing.copy';

export const LANDING_ZH: LandingDictionary = {
    ...createTemplateDictionary('zh'),
    common: {
        startFree: '课程目录',
        viewProgram: '了解流程',
    },

    header: {
        navLabel: '页面导航',
        nav: {
            inside: '功能',
            program: '适用人群',
            portfolio: '项目',
            faq: '常见问题',
        },
    },

    hero: {
        chip: '在线课程创作平台',
        titleStart: '创建',
        titleAccent: '自己的在线课程',
        titleEnd: '',
        subtitle: '在一个界面中准备课程大纲、课时和学习材料。',
        primaryCta: '课程目录',
        micro: '演示项目 · 不涉及真实支付',
        author: {
            label: 'CourseHub',
            name: 'CourseHub',
            role: '',
        },
        graph: {
            ariaLabel: '连接作者、课程、课时和材料的关系图',
        },
        stats: [],
    },
};

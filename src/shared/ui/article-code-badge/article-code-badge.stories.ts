import type { Meta, StoryObj } from '@storybook/angular-vite';

import type { ArticleKind } from '../../api/contracts';
import { ArticleCodeBadgeComponent } from './article-code-badge.component';

const KINDS: readonly ArticleKind[] = ['GLOSSARY', 'CHEATSHEET', 'ALGORITHM', 'INTERVIEW_TASK'];

interface ArticleCodeBadgeArgs {
    code: string;
    kind: ArticleKind;
    planned: boolean;
    hintText: string | null;
}

/**
 * Код статьи из плана: Гл — глоссарий, Шп — шпаргалка, Ал — алгоритм, Зд — задача
 * с собеседования. Цвет — по типу; planned — статья ещё не написана (приглушённый вид).
 * Подсказка (title) — название типа на языке интерфейса.
 */
const meta = {
    title: 'Shared/UI/ArticleCodeBadge',
    component: ArticleCodeBadgeComponent,
    argTypes: {
        kind: { control: 'inline-radio', options: KINDS },
        hintText: { description: 'null — название типа статьи из словаря' },
    },
    args: {
        code: 'Гл-08',
        kind: 'GLOSSARY',
        planned: false,
        hintText: null,
    },
    render: (args) => ({
        props: args,
        template: `<app-article-code-badge [code]="code" [kind]="kind" [planned]="planned" [hintText]="hintText" />`,
    }),
} satisfies Meta<ArticleCodeBadgeArgs>;

export default meta;
type Story = StoryObj<ArticleCodeBadgeArgs>;

export const Playground: Story = {};

/** Все типы, опубликованные и запланированные — как в колонке «Статьи» силлабуса */
export const Kinds: Story = {
    parameters: { controls: { disable: true } },
    render: () => ({
        props: {
            items: [
                { code: 'Гл-08', kind: 'GLOSSARY' },
                { code: 'Шп-03', kind: 'CHEATSHEET' },
                { code: 'Ал-12', kind: 'ALGORITHM' },
                { code: 'Зд-20', kind: 'INTERVIEW_TASK' },
            ],
        },
        template: `
            <div style="display: grid; gap: 12px;">
                <div style="display: flex; gap: 8px;">
                    @for (item of items; track item.code) {
                        <app-article-code-badge [code]="item.code" [kind]="item.kind" />
                    }
                </div>
                <div style="display: flex; gap: 8px;">
                    @for (item of items; track item.code) {
                        <app-article-code-badge [code]="item.code" [kind]="item.kind" [planned]="true" />
                    }
                </div>
            </div>
        `,
    }),
};

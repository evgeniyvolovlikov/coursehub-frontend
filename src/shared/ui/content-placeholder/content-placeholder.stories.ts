import type { Meta, StoryObj } from '@storybook/angular-vite';

import {
    ContentPlaceholderComponent,
    type ContentPlaceholderKind,
    type ContentPlaceholderRatio,
} from './content-placeholder.component';

interface PlaceholderArgs {
    kind: ContentPlaceholderKind;
    label: string | undefined;
    ratio: ContentPlaceholderRatio | undefined;
}

const KINDS: readonly ContentPlaceholderKind[] = [
    'video',
    'image',
    'avatar',
    'logo',
    'banner',
    'illustration',
    'document',
];

const meta = {
    title: 'Shared/UI/ContentPlaceholder',
    component: ContentPlaceholderComponent,
    argTypes: {
        kind: { control: 'select', options: KINDS },
        label: { control: 'text' },
        ratio: { control: 'select', options: ['16 / 9', '1 / 1', '3 / 1', 'auto'] },
    },
    args: {
        kind: 'video',
        label: undefined,
        ratio: undefined,
    },
    parameters: { layout: 'padded' },
    render: (args) => ({
        props: args,
        template: `
            <app-content-placeholder [kind]="kind" [label]="label" [ratio]="ratio" />
        `,
    }),
} satisfies Meta<PlaceholderArgs>;

export default meta;
type Story = StoryObj<PlaceholderArgs>;

export const Playground: Story = {};
export const Avatar: Story = { args: { kind: 'avatar' } };
export const Logo: Story = { args: { kind: 'logo' } };
export const Banner: Story = { args: { kind: 'banner' } };
export const Document: Story = { args: { kind: 'document' } };

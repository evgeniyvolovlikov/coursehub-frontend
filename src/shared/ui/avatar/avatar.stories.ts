import type { Meta, StoryObj } from '@storybook/angular-vite';

import { AvatarComponent } from './avatar.component';

type AvatarSize = 'sm' | 'md' | 'lg';
const SIZES: readonly AvatarSize[] = ['sm', 'md', 'lg'];

interface AvatarArgs {
    src: string | undefined;
    name: string;
    label: string;
    size: AvatarSize;
    withChevron: boolean;
}

/**
 * Аватар пользователя: картинка со скелетоном загрузки; нет картинки или она не
 * загрузилась — инициалы. С именем картинка декоративная, без имени — role="img".
 */
const meta = {
    title: 'Shared/UI/Avatar',
    component: AvatarComponent,
    argTypes: {
        size: { control: 'inline-radio', options: SIZES },
        src: { control: 'text' },
    },
    args: {
        src: '/storybook-assets/cover-sample.svg',
        name: 'Евгений Петров',
        label: 'Студент',
        size: 'md',
        withChevron: false,
    },
    render: (args) => ({
        props: args,
        template: `
            <app-avatar [src]="src" [name]="name" [label]="label" [size]="size" [withChevron]="withChevron" />
        `,
    }),
} satisfies Meta<AvatarArgs>;

export default meta;
type Story = StoryObj<AvatarArgs>;

export const Playground: Story = {};

/** Нет картинки — инициалы из имени */
export const Initials: Story = {
    args: { src: undefined },
};

/** Картинка не загрузилась (битый адрес) — тоже инициалы, без «сломанной» иконки.
 * 404 на not-found.png в консоли — ожидаемый: так и проверяется ветка ошибки. */
export const BrokenImage: Story = {
    args: { src: '/storybook-assets/not-found.png' },
};

/** Без имени — только кружок; доступное имя «Пользователь» */
export const WithoutName: Story = {
    args: { name: '', src: undefined },
};

/** Триггер меню в шапке */
export const HeaderTrigger: Story = {
    args: { withChevron: true, size: 'sm' },
};

export const Sizes: Story = {
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { sizes: SIZES },
        template: `
            <div style="display: flex; gap: 24px; align-items: center;">
                @for (size of sizes; track size) {
                    <app-avatar [size]="size" name="Анна Смирнова" label="Студент" />
                }
            </div>
        `,
    }),
};

/**
 * Худший реальный случай (break-ui): логин с бэкенда — до 20 латинских символов + «_» +
 * 8 hex, без пробелов. В узком контейнере имя обрезается многоточием, полное — в title.
 */
export const WorstCaseLongName: Story = {
    args: {
        src: undefined,
        name: 'aleksandrawisniewskak_3fa9c2d1',
        withChevron: true,
        size: 'sm',
    },
    render: (args) => ({
        props: args,
        template: `
            <div style="width: 180px; padding: 8px; border: 1px dashed currentColor;">
                <app-avatar [src]="src" [name]="name" [label]="label" [size]="size" [withChevron]="withChevron" />
            </div>
        `,
    }),
};

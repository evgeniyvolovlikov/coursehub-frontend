import type { Meta, StoryObj } from '@storybook/angular-vite';

import { CoverImageComponent } from './cover-image.component';

interface CoverImageArgs {
    src: string | null;
    alt: string;
    priority: boolean;
    width: number;
}

/**
 * Обложка курса или урока: NgOptimizedImage в режиме fill (заполняет родителя),
 * скелетон до загрузки; нет картинки или ошибка — логотип-заглушка.
 * Размер задаёт родитель — в историях это рамка 16:9.
 */
const meta = {
    title: 'Shared/UI/CoverImage',
    component: CoverImageComponent,
    argTypes: {
        src: { control: 'text' },
        width: { control: { type: 'range', min: 200, max: 720, step: 20 } },
    },
    args: {
        src: '/storybook-assets/cover-sample.svg',
        alt: 'Обложка курса Modern Angular',
        priority: false,
        width: 480,
    },
    render: (args) => ({
        props: args,
        template: `
            <div [style.width.px]="width" style="position: relative; aspect-ratio: 16 / 9;">
                <app-cover-image [src]="src" [alt]="alt" [priority]="priority" />
            </div>
        `,
    }),
} satisfies Meta<CoverImageArgs>;

export default meta;
type Story = StoryObj<CoverImageArgs>;

export const Playground: Story = {};

/** Обложка не задана — заглушка */
export const NoImage: Story = {
    args: { src: null },
};

/** Адрес битый — после ошибки загрузки тоже заглушка.
 * 404 на not-found.png в консоли — ожидаемый: так и проверяется ветка ошибки. */
export const BrokenImage: Story = {
    args: { src: '/storybook-assets/not-found.png' },
};

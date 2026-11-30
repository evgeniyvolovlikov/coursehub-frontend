import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';

import { CheckboxComponent } from '../checkbox';
import { SettingRowComponent } from './setting-row.component';

interface SettingRowArgs {
    label: string;
    description: string;
}

/**
 * Строка настройки: слева название и пояснение, справа контрол (ng-content).
 * На узком экране контрол уходит под текст — проверьте на ширине 375 px.
 */
const meta = {
    title: 'Shared/UI/SettingRow',
    component: SettingRowComponent,
    decorators: [moduleMetadata({ imports: [CheckboxComponent] })],
    args: {
        label: 'Автовоспроизведение',
        description: 'Следующий урок начнётся сам, когда закончится текущий.',
    },
    parameters: { layout: 'padded' },
    render: (args) => ({
        props: args,
        template: `
            <div style="max-width: 640px;">
                <app-setting-row [label]="label" [description]="description">
                    <app-checkbox [checked]="true">Включено</app-checkbox>
                </app-setting-row>
            </div>
        `,
    }),
} satisfies Meta<SettingRowArgs>;

export default meta;
type Story = StoryObj<SettingRowArgs>;

export const Playground: Story = {};

export const WithoutDescription: Story = {
    args: { description: '' },
};

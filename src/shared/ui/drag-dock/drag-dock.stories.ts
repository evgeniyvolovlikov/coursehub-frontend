import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';

import { ButtonComponent } from '../button';
import { DrawerComponent } from '../drawer';
import { IconComponent } from '../icon';
import { DEFAULT_DOCK, type DockPosition } from './dock-position';
import { DragDockDirective } from './drag-dock.directive';

interface DragDockArgs {
    dock: DockPosition;
}

/**
 * Кнопка, которую можно перетащить по экрану: отпущенная, она прилипает к левому или
 * правому краю, и панель открывается с той же стороны — как кнопка «A-Z» справочника.
 * Клавиатура: Shift + ←/→ — сторона, Shift + ↑/↓ — высота.
 */
const meta = {
    title: 'Shared/UI/DragDock',
    decorators: [
        moduleMetadata({
            imports: [DragDockDirective, ButtonComponent, DrawerComponent, IconComponent],
        }),
    ],
    args: { dock: DEFAULT_DOCK },
    parameters: {
        layout: 'fullscreen',
        docs: { story: { inline: false, height: '480px' } },
    },
    render: (args) => ({
        props: { ...args, open: false },
        template: `
            <p style="padding: 24px; max-width: 480px;">
                Перетащите круглую кнопку в любое место и отпустите: она встанет к ближайшему краю.
                Сторона: <strong>{{ dock.side }}</strong>, высота: <strong>{{ dock.ratio.toFixed(2) }}</strong>
            </p>
            <div
                style="position: fixed; z-index: 10; touch-action: none; user-select: none;"
                [appDragDock]="dock"
                (dockChange)="dock = $event"
            >
                <button app-button variant="fab" size="xl" color="primary" aria-label="Справочник" (click)="open = !open">
                    <app-icon name="book-open" size="m" />
                </button>
            </div>
            <app-drawer [(isOpen)]="open" [side]="dock.side" [closeBtnPosition]="dock.side">
                <h2 drawer-header style="margin: 0;">Справочник</h2>
                <p>Панель выезжает со стороны кнопки: {{ dock.side }}.</p>
            </app-drawer>
        `,
    }),
} satisfies Meta<DragDockArgs>;

export default meta;
type Story = StoryObj<DragDockArgs>;

export const Playground: Story = {};

export const DockedLeftTop: Story = {
    args: { dock: { side: 'left', ratio: 0 } },
};

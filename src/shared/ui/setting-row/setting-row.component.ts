import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Строка настройки: слева название и пояснение, справа контрол.
 * Общий паттерн для всех будущих настроек (уведомления, часовой пояс…):
 * одинаковое выравнивание, на узком экране контрол уходит под текст.
 */
@Component({
    selector: 'app-setting-row',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="setting-row__text">
            <span class="setting-row__label">{{ label() }}</span>
            @if (description()) {
                <p class="setting-row__description">{{ description() }}</p>
            }
        </div>
        <div class="setting-row__control">
            <ng-content />
        </div>
    `,
    styleUrl: './setting-row.component.scss',
})
export class SettingRowComponent {
    readonly label = input.required<string>();
    readonly description = input<string>('');
}

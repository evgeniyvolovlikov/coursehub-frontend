import { ChangeDetectionStrategy, Component, DOCUMENT, effect, inject, input } from '@angular/core';

import { type Lang, LanguageStore } from '@shared/i18n';

export type StorybookTheme = 'light' | 'dark';

/**
 * Обёртка каждой истории: язык и тема из тулбара Storybook (globals locale/theme).
 * Язык меняется через LanguageStore — тот же путь, что у переключателя в приложении,
 * поэтому injectTranslate() и пайп transloco в компонентах перерисовываются сами.
 * Тема — атрибут <html data-theme>, как у ThemeStore.
 */
@Component({
    selector: 'app-storybook-shell',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<ng-content />',
    styles: ':host { display: contents; }',
})
export class StorybookShellComponent {
    private readonly language = inject(LanguageStore);
    private readonly document = inject(DOCUMENT);

    readonly lang = input<Lang>('ru');
    readonly theme = input<StorybookTheme>('light');

    constructor() {
        effect(() => {
            const lang = this.lang();
            this.language.setLang(lang).catch((error: unknown) => console.error(error));
        });
        effect(() => {
            const root = this.document.documentElement;
            root.dataset['theme'] = this.theme();
            root.style.colorScheme = this.theme();
        });
    }
}

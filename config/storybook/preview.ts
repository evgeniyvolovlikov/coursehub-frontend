import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import {
    type Preview,
    applicationConfig,
    componentWrapperDecorator,
    moduleMetadata,
} from '@storybook/angular-vite';

import { provideEnvironment } from '@shared/config/environment.config';
import { provideI18n } from '@shared/i18n';

// Глобальные стили приложения: токены, шрифты, reset — иначе компоненты без CSS-переменных
import '../../src/index.scss';
import { StorybookShellComponent } from './storybook-shell.component';

const preview: Preview = {
    decorators: [
        /**
         * Язык и тема из тулбара (кнопки «глобус» и «кисть» над холстом).
         * Обёртка — компонент, поэтому смена языка не пересоздаёт приложение истории.
         */
        componentWrapperDecorator(StorybookShellComponent, ({ globals }) => ({
            lang: globals['locale'],
            theme: globals['theme'],
        })),
        // componentWrapperDecorator только рисует тег обёртки, а standalone-компонент
        // нужно импортировать в сгенерированный шаблон истории — иначе NG0304/NG0303
        moduleMetadata({ imports: [StorybookShellComponent] }),
        /**
         * Провайдеры, которые в приложении даёт app.config.ts. Только то, что нужно UI:
         * истории — для dumb-компонентов, API в них не вызывается.
         */
        applicationConfig({
            providers: [
                // IconService грузит SVG из /icons через HttpClient
                provideHttpClient(withFetch()),
                // routerLink в ссылках-кнопках (<a app-button [routerLink]>) и логотипе.
                // Маршрут-«пустышка» на любой адрес: начальная навигация на /iframe.html и
                // клики по ссылкам в историях не падают с NG04002 «Cannot match any routes»
                provideRouter([{ path: '**', children: [] }]),
                // На случай компонента, который инжектит ENVIRONMENT; запросы в историях не делаются
                provideEnvironment({ production: false, apiUrl: '/api' }),
                // Тексты интерфейса: aria-подписи, ошибки валидации, кнопки модалок — через Transloco
                provideI18n(),
            ],
        }),
    ],

    globalTypes: {
        locale: {
            description: 'Язык интерфейса',
            toolbar: {
                title: 'Язык',
                icon: 'globe',
                items: [
                    { value: 'ru', title: 'Русский' },
                    { value: 'en', title: 'English' },
                    { value: 'zh', title: '中文' },
                ],
                dynamicTitle: true,
            },
        },
        theme: {
            description: 'Тема оформления',
            toolbar: {
                title: 'Тема',
                icon: 'paintbrush',
                items: [
                    { value: 'light', title: 'Светлая', icon: 'sun' },
                    { value: 'dark', title: 'Тёмная', icon: 'moon' },
                ],
                dynamicTitle: true,
            },
        },
    },

    initialGlobals: {
        locale: 'ru',
        theme: 'light',
    },

    // Страница Docs для каждого компонента без отдельного .mdx
    tags: ['autodocs'],

    parameters: {
        layout: 'centered',
        controls: {
            expanded: true,
            matchers: { color: /(background|color)$/i, date: /Date$/i },
        },
        a11y: {
            // 'todo' — нарушения видны во вкладке, но не валят прогон; 'error' — когда всё починим
            test: 'todo',
        },
    },
};

export default preview;

import type { StorybookConfig } from '@storybook/angular-vite';
import { dirname, resolve } from 'node:path';
import ts from 'typescript';

/**
 * Конфиг Storybook живёт в config/storybook (а не в .storybook по умолчанию), поэтому:
 *  - в angular.json у обоих builder'ов указан configDir: "config/storybook";
 *  - путь к tsconfig задан явно (дефолт фреймворка — ./.storybook/tsconfig.json);
 *  - все пути ниже считаются от корня репозитория, а не от этой папки.
 *
 * Builder'ы запускаются из корня (`ng run ngalg:storybook`), поэтому корень = process.cwd().
 */
const WORKSPACE_ROOT = process.cwd();
const fromRoot = (...segments: string[]): string => resolve(WORKSPACE_ROOT, ...segments);

/**
 * Алиасы @shared/*, @entities/* … из compilerOptions.paths корневого tsconfig.json.
 * Vite не читает paths сам; вместо плагина vite-tsconfig-paths строим resolve.alias
 * из того же tsconfig — один источник правды, без зависимости от API плагина.
 */
function aliasesFromTsconfig(tsconfigPath: string): { find: RegExp; replacement: string }[] {
    const { config, error } = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
    if (error) {
        throw new Error(ts.flattenDiagnosticMessageText(error.messageText, '\n'));
    }

    const options = (config as { compilerOptions?: ts.CompilerOptions }).compilerOptions ?? {};
    const baseDir = resolve(dirname(tsconfigPath), options.baseUrl ?? '.');
    const paths = options.paths ?? {};

    return Object.entries(paths).flatMap(([pattern, [target]]) => {
        if (!target || !pattern.endsWith('/*') || !target.endsWith('/*')) return [];

        const prefix = pattern.slice(0, -2).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return [
            {
                find: new RegExp(`^${prefix}/(.*)$`),
                replacement: `${resolve(baseDir, target.slice(0, -2))}/$1`,
            },
        ];
    });
}

const config: StorybookConfig = {
    // Пути в stories/staticDirs — относительно этой папки (config/storybook)
    stories: ['../../src/**/*.stories.ts'],

    addons: [
        // Автодокументация по inputs/outputs (tags: ['autodocs'] в preview.ts)
        '@storybook/addon-docs',
        // Проверка доступности каждой истории (axe-core) — вкладка «Accessibility»
        '@storybook/addon-a11y',
    ],

    framework: {
        name: '@storybook/angular-vite',
        options: {
            // Относительно корня репозитория; без этого фреймворк ищет ./.storybook/tsconfig.json
            tsconfig: './config/storybook/tsconfig.json',
        },
    },

    // /icons/*.svg (IconService) и /fonts/* (_font-faces.scss) грузятся из public/.
    // Картинки только для историй — отдельно, чтобы не попали в сборку приложения
    staticDirs: ['../../public', { from: './assets', to: '/storybook-assets' }],

    async viteFinal(viteConfig) {
        const { mergeConfig } = await import('vite');

        return mergeConfig(viteConfig, {
            // Зеркало loader ".md": "text" из angular.json: статьи импортируются строкой
            plugins: [
                {
                    name: 'markdown-as-text',
                    transform: (code: string, id: string): string | null =>
                        id.endsWith('.md') ? `export default ${JSON.stringify(code)};` : null,
                },
            ],
            resolve: {
                alias: aliasesFromTsconfig(fromRoot('tsconfig.json')),
            },
            css: {
                preprocessorOptions: {
                    scss: {
                        // Зеркало stylePreprocessorOptions из angular.json: `@use 'media'` в компонентах
                        loadPaths: [fromRoot('src/styles')],
                        silenceDeprecations: ['import'],
                    },
                },
            },
        });
    },
};

export default config;

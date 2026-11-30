# config/

Инфраструктура разработки, которая не попадает в сборку приложения.

| Папка        | Что внутри                                                 | Кто читает                                                                  |
| ------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------- |
| `storybook/` | `main.ts`, `preview.ts`, `tsconfig.json`                   | builder'ы `storybook` / `storybook:build` в `angular.json` (`configDir`)    |
| `testing/`   | `test-providers.ts`, `test-setup.ts`, `tsconfig.spec.json` | builder `test` в `angular.json` (`providersFile`, `setupFiles`, `tsConfig`) |

Тестовые данные (`src/testing/fixtures`) остаются в `src/`: это код тестов, а не настройка.

## Команды

```bash
npm test                 # unit-тесты в watch-режиме
npm run test:coverage    # прогон с покрытием + HTML-отчёт
npm run storybook        # http://localhost:6006
npm run storybook:build  # статическая сборка в dist/storybook
```

CLI Storybook по умолчанию ищет `.storybook/`, поэтому его команды запускаются с `--config-dir`:

```bash
npx storybook add <addon> --config-dir config/storybook
```

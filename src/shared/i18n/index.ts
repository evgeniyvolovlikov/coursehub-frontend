export * from './i18n.config';
export { LanguageStore } from './language.store';
export { provideI18n } from './provide-i18n';
export { TranslatedTitleStrategy } from './translated-title.strategy';
export {
    type TranslateFn,
    type TranslateParams,
    injectTranslate,
    translateLabels,
} from './translate';

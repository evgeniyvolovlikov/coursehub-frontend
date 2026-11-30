/**
 * Очистка SVG иконок — отдельно от html-sanitizer.ts намеренно.
 *
 * Иконки нужны на каждой странице, поэтому IconService в main-бандле. Раньше он брал
 * HtmlSanitizer, а вместе с ним marked и DOMPurify (~90 КБ) — ради одного вызова.
 * SVG иконок — НЕ пользовательский контент: это файлы нашей сборки (public/icons),
 * поэтому достаточно вырезать активное содержимое без DOM-парсера. Пользовательский
 * HTML по-прежнему проходит только через HtmlSanitizer (DOMPurify + allow-list).
 */
export function stripSvgActiveContent(raw: string): string {
    return raw
        .replace(/<script[\s\S]*?<\/script\s*>/gi, '')
        .replace(/<foreignObject[\s\S]*?<\/foreignObject\s*>/gi, '')
        .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s/>]+)/gi, '')
        .replace(/((?:xlink:)?href\s*=\s*["'])\s*javascript:[^"']*/gi, '$1#');
}

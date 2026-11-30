import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import type { EnvironmentProviders, Provider } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';

import { SERVER_ICON_SOURCE } from '@shared/ui/icon';
import type { IconName } from '@shared/ui/icon';

/**
 * Иконки в тестах компонентов. IconService создаёт HttpClient из HttpBackend прямо
 * в поле класса, поэтому без provideHttpClient любой компонент с <app-icon> падает
 * с NullInjectorError. Источник SVG подменяется на синхронный «серверный»: вместо
 * запроса к /icons/<name>.svg — разметка <svg data-icon="<name>">, по которой
 * тест видит, какая иконка отрисована.
 */
export function provideTestIcons(): (Provider | EnvironmentProviders)[] {
    return [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
            provide: SERVER_ICON_SOURCE,
            useValue: (name: IconName): Promise<string> =>
                Promise.resolve(`<svg data-icon="${name}"></svg>`),
        },
    ];
}

/** Дождаться перерисовки (zoneless: события и сигналы планируют change detection асинхронно) */
export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
    await fixture.whenStable();
    // Промисы и afterNextRender, запланированные во время первой стабилизации
    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
}

/** Элемент по селектору; нет — понятная ошибка вместо «cannot read properties of null» */
export function query<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Элемент не найден: ${selector}`);
    return element;
}

export function queryAll<T extends Element = HTMLElement>(root: ParentNode, selector: string): T[] {
    return Array.from(root.querySelectorAll<T>(selector));
}

/** Корневой DOM-элемент фикстуры */
export function host(fixture: ComponentFixture<unknown>): HTMLElement {
    return fixture.nativeElement as HTMLElement;
}

/** Нормализованный текст: без лишних пробелов и переносов из шаблона */
export function text(element: Element | null): string {
    return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

export function keydown(
    target: EventTarget,
    key: string,
    init: KeyboardEventInit = {},
): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
}

/** Ввод в поле: значение + событие input, как при наборе с клавиатуры */
export function typeInto(field: HTMLInputElement | HTMLTextAreaElement, value: string): void {
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Уход фокуса: blur не всплывает, поэтому слушатели Angular вешаются на сам элемент */
export function blur(field: HTMLElement): void {
    field.dispatchEvent(new FocusEvent('blur'));
}

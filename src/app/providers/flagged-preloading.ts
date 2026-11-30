import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { type PreloadingStrategy, type Route } from '@angular/router';

import { type Observable, of } from 'rxjs';

/**
 * Фоновая загрузка чанков только для маршрутов с `data: { preload: true }`.
 *
 * Не PreloadAllModules: он качал бы и редакторы курса и статей, и админку — тяжёлые
 * чанки, которые студенту не нужны (лишний трафик на телефоне). Помечены страницы,
 * куда студент переходит дальше всего чаще: страница курса с уроками.
 * На сервере не грузим ничего: SSR-рендеру чанки соседних страниц не нужны.
 */
@Injectable({ providedIn: 'root' })
export class FlaggedPreloading implements PreloadingStrategy {
    private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

    preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
        return this.isBrowser && route.data?.['preload'] === true ? load() : of(null);
    }
}

import { Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { type RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { TranslocoService } from '@jsverse/transloco';
import { take } from 'rxjs';

/**
 * Заголовок вкладки из `title` маршрута — это ключ словаря (`routes.course`), а не текст.
 *
 * selectTranslate дожидается загрузки словаря: на первой навигации ключ не «мелькает».
 * При смене языка заголовок переводится заново, но только если его не поменяла страница
 * сама (SeoService ставит название курса, сертификата и т. п.) — иначе язык затёр бы его.
 */
@Injectable()
export class TranslatedTitleStrategy extends TitleStrategy {
    private readonly title = inject(Title);
    private readonly transloco = inject(TranslocoService);

    private key: string | null = null;
    private applied: string | null = null;

    public constructor() {
        super();
        this.transloco.langChanges$.pipe(takeUntilDestroyed()).subscribe(() => {
            if (this.applied !== null && this.title.getTitle() === this.applied) this.apply();
        });
    }

    public override updateTitle(snapshot: RouterStateSnapshot): void {
        this.key = this.buildTitle(snapshot) ?? null;
        this.apply();
    }

    private apply(): void {
        const key = this.key;
        if (!key) return;
        this.transloco
            .selectTranslate<string>(key)
            .pipe(take(1))
            .subscribe((text) => {
                if (this.key !== key) return; // за время загрузки словаря ушли на другую страницу
                this.applied = text;
                this.title.setTitle(text);
            });
    }
}

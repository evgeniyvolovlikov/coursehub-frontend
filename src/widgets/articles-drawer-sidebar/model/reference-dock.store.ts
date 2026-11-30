import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

import { DEFAULT_DOCK, type DockPosition, isSameDock, parseDock } from '@shared/ui/drag-dock';

const STORAGE_KEY = 'ngalg.reference-dock';

/**
 * Где стоит кнопка «Справочник» и с какой стороны выезжает панель статей.
 * Выбор запоминается в браузере (localStorage): перетащил кнопку влево — справочник
 * и дальше открывается слева, в том числе после перезагрузки.
 *
 * SSR: на сервере выбора не знаем — кнопка рисуется справа внизу, как раньше,
 * а в браузере сразу встаёт на сохранённое место.
 */
@Injectable()
export class ReferenceDockStore {
    private readonly storage = isPlatformBrowser(inject(PLATFORM_ID))
        ? (inject(DOCUMENT).defaultView?.localStorage ?? null)
        : null;

    private readonly state = signal<DockPosition>(this.read() ?? DEFAULT_DOCK);

    readonly dock = this.state.asReadonly();

    set(dock: DockPosition): void {
        if (isSameDock(dock, this.state())) return;
        this.state.set(dock);
        this.write(dock);
    }

    // localStorage недоступен в приватном режиме части браузеров — тогда просто не запоминаем
    private read(): DockPosition | null {
        try {
            const raw = this.storage?.getItem(STORAGE_KEY);
            return raw ? parseDock(JSON.parse(raw)) : null;
        } catch {
            return null;
        }
    }

    private write(dock: DockPosition): void {
        try {
            this.storage?.setItem(STORAGE_KEY, JSON.stringify(dock));
        } catch {
            /* не сохранилось — выбор действует до перезагрузки */
        }
    }
}

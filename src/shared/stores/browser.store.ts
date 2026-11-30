import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class BrowserService {
    private readonly document = inject(DOCUMENT);

    navigateExternal(url: string): void {
        this.document.defaultView?.location.assign(url);
    }
}

import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoaderService {
    private readonly loadingState = signal(false);

    readonly isLoading = this.loadingState.asReadonly();

    show(): void {
        this.loadingState.set(true);
    }

    hide(): void {
        this.loadingState.set(false);
    }
}

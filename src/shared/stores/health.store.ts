import { Injectable, inject, signal } from '@angular/core';

import { finalize } from 'rxjs/operators';

import { HealthApiService } from '../services/health-api.service';

type HealthStatus = 'idle' | 'checking' | 'up' | 'down';

@Injectable({ providedIn: 'root' })
export class HealthStore {
    private readonly healthApi = inject(HealthApiService);

    private readonly statusState = signal<HealthStatus>('idle');
    private readonly lastCheckedState = signal<string | null>(null);

    readonly status = this.statusState.asReadonly();
    readonly lastChecked = this.lastCheckedState.asReadonly();

    check(): void {
        this.statusState.set('checking');

        this.healthApi
            .check()
            .pipe(finalize(() => this.lastCheckedState.set(new Date().toISOString())))
            .subscribe({
                next: () => this.statusState.set('up'),
                error: () => this.statusState.set('down'),
            });
    }
}

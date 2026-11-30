import {
    ChangeDetectionStrategy,
    Component,
    booleanAttribute,
    computed,
    input,
} from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

@Component({
    selector: 'app-progress-bar',
    imports: [TranslocoPipe],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './progress-bar.component.html',
    styleUrl: './progress-bar.component.scss',
})
export class ProgressBarComponent {
    readonly value = input<number>(0);
    readonly showValue = input(true, { transform: booleanAttribute });
    readonly ariaLabel = input<string | null>(null);

    /** Клэмп на случай рассинхрона статистики с бекенда */
    protected readonly clampedValue = computed(() =>
        Math.min(100, Math.max(0, Math.round(this.value()))),
    );
}

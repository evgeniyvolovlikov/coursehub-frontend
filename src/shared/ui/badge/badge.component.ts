import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type BadgeVariant = 'primary' | 'info' | 'success' | 'warning' | 'error' | 'outline';
export type BadgeSize = 'sm' | 'md' | 'lg';

@Component({
    selector: 'app-badge',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<ng-content />',
    styleUrl: './badge.component.scss',
    host: {
        '[class]': 'hostClasses()',
    },
})
export class BadgeComponent {
    readonly variant = input<BadgeVariant>('primary');
    readonly size = input<BadgeSize>('md');

    protected readonly hostClasses = computed(
        () => `badge badge--${this.variant()} badge--${this.size()}`,
    );
}

import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { IconComponent } from '../icon';

const FALLBACK_INITIALS = '?';

@Component({
    selector: 'app-avatar',
    standalone: true,
    imports: [IconComponent, TranslocoPipe],
    templateUrl: './avatar.component.html',
    styleUrl: './avatar.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarComponent {
    readonly src = input<string | undefined>(undefined);
    readonly label = input<string>('');
    readonly name = input<string>('');
    readonly size = input<'sm' | 'md' | 'lg'>('md');
    readonly withChevron = input<boolean>(false);

    protected readonly isImageError = linkedSignal({ source: this.src, computation: () => false });
    protected readonly isImageLoading = linkedSignal({ source: this.src, computation: () => true });

    protected readonly showImage = computed(() => !!this.src() && !this.isImageError());

    protected readonly initials = computed(() => {
        const [first = '', second = ''] = this.name().trim().split(/\s+/);
        return (first.charAt(0) + second.charAt(0)).toUpperCase() || FALLBACK_INITIALS;
    });

    protected onImageLoad(): void {
        this.isImageLoading.set(false);
    }

    protected onImageError(): void {
        this.isImageError.set(true);
        this.isImageLoading.set(false);
    }
}

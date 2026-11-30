import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    booleanAttribute,
    computed,
    inject,
    input,
} from '@angular/core';

export type ButtonVariant = 'clear' | 'outline' | 'filled' | 'fab';
export type ButtonColor = 'default' | 'primary' | 'error' | 'success';
export type ButtonSize = 's' | 'm' | 'l' | 'xl';

@Component({
    selector: 'button[app-button], a[app-button]',
    standalone: true,
    templateUrl: './button.component.html',
    styleUrl: './button.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'app-button',
        '[class.app-button--variant-clear]': 'variant() === "clear"',
        '[class.app-button--variant-outline]': 'variant() === "outline"',
        '[class.app-button--variant-filled]': 'variant() === "filled"',
        '[class.app-button--variant-fab]': 'variant() === "fab"',
        '[class.app-button--color-default]': 'color() === "default"',
        '[class.app-button--color-primary]': 'color() === "primary"',
        '[class.app-button--color-error]': 'color() === "error"',
        '[class.app-button--color-success]': 'color() === "success"',
        '[class.app-button--size-s]': 'size() === "s"',
        '[class.app-button--size-m]': 'size() === "m"',
        '[class.app-button--size-l]': 'size() === "l"',
        '[class.app-button--size-xl]': 'size() === "xl"',
        '[class.app-button--disabled]': 'isDisabled()',
        '[class.app-button--full-width]': 'fullWidth()',
        '[attr.type]': 'isAnchor ? null : type()',
        '[attr.disabled]': 'isAnchor ? null : (isDisabled() ? "" : null)',
        '[attr.aria-disabled]': 'isAnchor && isDisabled() ? "true" : null',
        '[attr.tabindex]': 'isAnchor && isDisabled() ? -1 : null',
    },
})
export class ButtonComponent {
    readonly variant = input<ButtonVariant>('filled');
    readonly color = input<ButtonColor>('default');
    readonly size = input<ButtonSize>('m');
    readonly type = input<'button' | 'submit' | 'reset'>('button');
    readonly loading = input(false, { transform: booleanAttribute });
    readonly disabled = input(false, { transform: booleanAttribute });
    readonly fullWidth = input(false, { transform: booleanAttribute });

    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    /** Якоры нельзя дисейблить атрибутом — гасим клик вручную */
    protected readonly isAnchor = this.element.tagName === 'A';

    readonly isDisabled = computed(() => this.disabled() || this.loading());

    constructor() {
        const guard = (event: Event): void => this.guardClick(event);
        this.element.addEventListener('click', guard, { capture: true });
        inject(DestroyRef).onDestroy(() =>
            this.element.removeEventListener('click', guard, { capture: true }),
        );
    }

    private guardClick(event: Event): void {
        if (this.isDisabled()) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }
}

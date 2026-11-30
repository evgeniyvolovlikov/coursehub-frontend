import { NgControl, ValidationErrors } from '@angular/forms';

export interface ControlSnapshot {
    readonly touched: boolean;
    readonly invalid: boolean;
    readonly errors: ValidationErrors | null;
}

export const INITIAL_SNAPSHOT: ControlSnapshot = {
    touched: false,
    invalid: false,
    errors: null,
};

export function refreshSnapshot(ngControl: NgControl | null): ControlSnapshot {
    const control = ngControl?.control;
    if (!control) return INITIAL_SNAPSHOT;
    return {
        touched: control.touched,
        invalid: control.invalid,
        errors: control.errors,
    };
}

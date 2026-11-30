import { ChangeDetectionStrategy, Component } from '@angular/core';

import { AccountOverviewComponent } from '@widgets/account-overview';

@Component({
    selector: 'app-account-overview-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [AccountOverviewComponent],
    template: `<app-account-overview />`,
})
export class AccountOverviewPageComponent {}

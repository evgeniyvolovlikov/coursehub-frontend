import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { AccountNavigationComponent } from '@widgets/account-navigation';

import { ProfileAuthCardComponent } from '@entities/profile';
import { UserStore } from '@entities/user';

@Component({
    selector: 'app-account-layout',
    standalone: true,
    imports: [RouterOutlet, ProfileAuthCardComponent, AccountNavigationComponent, TranslocoPipe],
    templateUrl: './account-layout.component.html',
    styleUrl: './account-layout.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountLayoutComponent {
    protected readonly userStore = inject(UserStore);
}

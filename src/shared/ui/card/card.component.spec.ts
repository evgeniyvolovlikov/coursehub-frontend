import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { describe, expect, it } from 'vitest';

import { host, query, settle } from '../../../testing/ui';
import { CardComponent } from './card.component';

@Component({
    selector: 'app-card-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CardComponent],
    template: `<app-card><h3 class="title">Прогресс</h3></app-card>`,
})
class CardTestHostComponent {}

describe('CardComponent', () => {
    it('оборачивает содержимое в .ui-card', async () => {
        const fixture = TestBed.createComponent(CardTestHostComponent);
        await settle(fixture);

        const card = query(host(fixture), '.ui-card');
        expect(query(card, '.title').textContent).toBe('Прогресс');
    });
});

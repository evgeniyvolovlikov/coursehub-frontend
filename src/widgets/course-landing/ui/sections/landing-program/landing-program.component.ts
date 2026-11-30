import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { AccordionComponent } from '@shared/ui/accordion';
import { ButtonComponent } from '@shared/ui/button';
import { IconComponent } from '@shared/ui/icon';
import { type TabItem, TabsComponent } from '@shared/ui/tabs';

import { LandingI18n } from '../../../model/i18n/landing-i18n';
import { LANDING_ANCHORS, PROGRAM_STRUCTURE } from '../../../model/landing.content';
import type { ModuleNum, ProgramPhaseId } from '../../../model/landing.types';
import { TemplateLandingStore } from '../../../model/template-landing.store';
import { SectionHeadingComponent } from '../../section-heading/section-heading.component';

const FIRST_PHASE = PROGRAM_STRUCTURE[0];

/**
 * Программа: табы по фазам → модули в аккордеоне.
 * Табы сокращают страницу в 4 раза (16 модулей не вываливаются простынёй),
 * аккордеон раскрывает темы и результат модуля по запросу.
 * Открыт один модуль за раз — так проще сравнивать и не теряться.
 *
 * Структура (фазы, номера, размеры) — из PROGRAM_STRUCTURE, тексты — из словаря.
 * Выбранная фаза и открытый модуль хранятся по id, поэтому смена языка их не сбрасывает.
 */
@Component({
    selector: 'app-landing-program',
    standalone: true,
    imports: [
        TabsComponent,
        AccordionComponent,
        IconComponent,
        SectionHeadingComponent,
        TranslocoPipe,
        ButtonComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './landing-program.component.html',
    styleUrl: './landing-program.component.scss',
})
export class LandingProgramComponent {
    protected readonly template = inject(TemplateLandingStore, { optional: true });
    protected readonly openSection = signal<string | null>(null);
    protected readonly t = inject(LandingI18n).t;
    protected readonly anchors = LANDING_ANCHORS;

    protected readonly tabs = computed((): readonly TabItem<ProgramPhaseId>[] => {
        const phases = this.t().program.phases;
        return PROGRAM_STRUCTURE.map(({ id }) => ({
            id,
            label: phases[id].label,
            hint: phases[id].range,
        }));
    });

    protected readonly activePhaseId = signal<ProgramPhaseId>(FIRST_PHASE?.id ?? 'foundation');

    /** Номер открытого модуля; по умолчанию первый — видно, что внутри модуля */
    protected readonly openModule = signal<ModuleNum | null>(FIRST_PHASE?.modules[0]?.num ?? null);

    protected readonly activePhase = computed(() => {
        const program = this.t().program;
        const phase = PROGRAM_STRUCTURE.find((p) => p.id === this.activePhaseId()) ?? FIRST_PHASE;
        if (!phase) return null;

        return {
            id: phase.id,
            ...program.phases[phase.id],
            modules: phase.modules.map((module) => ({
                num: module.num,
                ...program.modules[module.num],
                meta: program.moduleMeta(module.lessons, module.hours),
            })),
        };
    });

    protected selectPhase(id: ProgramPhaseId): void {
        this.activePhaseId.set(id);
        // При смене фазы раскрываем её первый модуль — пустой экран из свёрнутых строк хуже
        this.openModule.set(PROGRAM_STRUCTURE.find((p) => p.id === id)?.modules[0]?.num ?? null);
    }

    protected toggleModule(num: ModuleNum, open: boolean): void {
        this.openModule.set(open ? num : null);
    }
}

import { DOCUMENT, Injectable, inject } from '@angular/core';

import {
    DEMO_SCENARIO_KEY,
    type DemoScenario,
    readDemoScenario,
} from '../../config/demo-scenario.config';
import { DEMO_PRIMARY_COURSE_ID } from '../../config/demo-template.config';
import { injectDemoMode } from '../../config/environment.config';
import { RouteBuilder } from '../../config/routes.config';
import { readDemoCourses } from './demo-course-data';

/** Reload once on switching so root stores and local API use the same scenario. */
@Injectable({ providedIn: 'root' })
export class DemoScenarioService {
    private readonly enabled = injectDemoMode();
    private readonly document = inject(DOCUMENT);

    readonly scenario = this.enabled ? readDemoScenario(this.storage()) : 'template';

    select(scenario: DemoScenario): boolean {
        const view = this.document.defaultView;
        const storage = this.storage();
        if (!this.enabled || !view || !storage) return false;

        try {
            const course =
                scenario === 'sample'
                    ? readDemoCourses(storage, scenario).courses.find(
                          (item) => item.id === DEMO_PRIMARY_COURSE_ID && item.isPublished,
                      )
                    : null;
            storage.setItem(DEMO_SCENARIO_KEY, scenario);
            view.location.assign(course ? RouteBuilder.COURSE_DETAILS(course.slug) : '/');
            return true;
        } catch {
            return false;
        }
    }

    private storage(): Storage | null {
        try {
            return this.document.defaultView?.localStorage ?? null;
        } catch {
            return null;
        }
    }
}

export type DemoScenario = 'template' | 'sample';

export const DEMO_SCENARIO_KEY = 'coursehub.demo.scenario.v1';

export function readDemoScenario(storage: Pick<Storage, 'getItem'> | null): DemoScenario {
    try {
        return storage?.getItem(DEMO_SCENARIO_KEY) === 'sample' ? 'sample' : 'template';
    } catch {
        return 'template';
    }
}

/** Keep the original template key for compatibility with existing browser data. */
export function scenarioStorageKey(key: string, scenario: DemoScenario): string {
    return scenario === 'sample' ? key + '.sample' : key;
}

import { type BootstrapContext, bootstrapApplication } from '@angular/platform-browser';

import { config } from './app/providers/app.config.server';
import { AppComponent } from './app/ui/app.component';

/** Точка входа SSR:тот же AppComponent, конфигурация — браузерная плюс серверная */
const bootstrap = (context: BootstrapContext): ReturnType<typeof bootstrapApplication> =>
    bootstrapApplication(AppComponent, config, context);

export default bootstrap;

import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** БЫЛО: единственный компонент без OnPush (при zoneless это лишние проверки на каждый тик) */
@Component({
    selector: 'app-loader',
    standalone: true,
    templateUrl: './loader.component.html',
    styleUrl: './loader.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoaderComponent {
    /** true — перекрывает весь экран (fixed); false — внутри родителя с position: relative */
    readonly isGlobal = input<boolean>(true);

    /** Подпись под спиннером (необязательно) */
    readonly label = input<string>('');
}

import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    computed,
    inject,
    input,
    viewChild,
} from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { Certificate } from '@shared/api/contracts';
import { injectDemoMode } from '@shared/config/environment.config';
import { LanguageStore } from '@shared/i18n';

import {
    CERTIFICATE_ISSUER,
    fitFontSize,
    formatCertificateDate,
} from '../../model/certificate-format';

/**
 * Палитра документа. Исключение из правила «цвета только токенами»: сертификат —
 * документ, а не часть интерфейса. Он одинаков в светлой и тёмной теме, а при выгрузке
 * в PNG (certificate-export.ts) CSS-переменные недоступны — нужны литеральные цвета.
 */
const PALETTE = {
    paper: '#fffdf8',
    ink: '#1e1b4b',
    brand: '#4f46e5',
    accent: '#6366f1',
    soft: '#c7d2fe',
    muted: '#64748b',
} as const;

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const MONO = "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";

/** Розетка печати: 24 луча вокруг центра (600, 712) */
const SEAL_POINTS = Array.from({ length: 48 }, (_, i) => {
    const angle = (Math.PI * i) / 24 - Math.PI / 2;
    const radius = i % 2 === 0 ? 62 : 54;
    const x = 600 + radius * Math.cos(angle);
    const y = 712 + radius * Math.sin(angle);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
}).join(' ');

/**
 * Сертификат как SVG 1200×848 (пропорции A4 альбомной). Dumb: данные и ссылка проверки
 * приходят снаружи. element() отдаёт <svg> для выгрузки в PNG — поэтому вся отрисовка
 * в атрибутах, без стилей компонента.
 */
@Component({
    selector: 'app-certificate-card',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslocoPipe],
    template: `
        @let item = certificate();
        <svg
            #sheet
            class="certificate-card"
            viewBox="0 0 1200 848"
            role="img"
            aria-labelledby="certificate-card-title"
            preserveAspectRatio="xMidYMid meet"
        >
            <title id="certificate-card-title">
                {{
                    'certificate.card.aria'
                        | transloco: { name: item.recipientName, course: item.courseTitle }
                }}
            </title>

            <rect
                width="1200"
                height="848"
                [attr.fill]="palette.paper"
            />
            <rect
                x="24"
                y="24"
                width="1152"
                height="800"
                fill="none"
                stroke-width="3"
                [attr.stroke]="palette.ink"
            />
            <rect
                x="38"
                y="38"
                width="1124"
                height="772"
                fill="none"
                stroke-width="1"
                [attr.stroke]="palette.soft"
            />
            <path
                d="M38 110 L110 38 M1090 38 L1162 110 M38 738 L110 810 M1090 810 L1162 738"
                stroke-width="1.5"
                [attr.stroke]="palette.accent"
            />

            <text
                x="600"
                y="132"
                text-anchor="middle"
                font-size="18"
                letter-spacing="6"
                font-weight="600"
                [attr.font-family]="sans"
                [attr.fill]="palette.brand"
            >
                {{ issuer }}
            </text>
            <text
                x="600"
                y="210"
                text-anchor="middle"
                font-size="54"
                letter-spacing="8"
                [attr.font-family]="serif"
                [attr.fill]="palette.ink"
            >
                {{ 'certificate.card.title' | transloco }}
            </text>
            <text
                x="600"
                y="252"
                text-anchor="middle"
                font-size="22"
                [attr.font-family]="sans"
                [attr.fill]="palette.muted"
            >
                {{ 'certificate.card.subtitle' | transloco }}
            </text>

            <text
                x="600"
                y="330"
                text-anchor="middle"
                font-size="20"
                [attr.font-family]="sans"
                [attr.fill]="palette.muted"
            >
                {{ 'certificate.card.certifies' | transloco }}
            </text>
            <text
                x="600"
                y="410"
                text-anchor="middle"
                [attr.font-size]="nameSize()"
                [attr.font-family]="serif"
                [attr.fill]="palette.ink"
            >
                {{ item.recipientName }}
            </text>
            <line
                x1="250"
                y1="440"
                x2="950"
                y2="440"
                stroke-width="1.5"
                [attr.stroke]="palette.soft"
            />
            <text
                x="600"
                y="492"
                text-anchor="middle"
                font-size="20"
                [attr.font-family]="sans"
                [attr.fill]="palette.muted"
            >
                {{ 'certificate.card.completed' | transloco }}
            </text>
            <text
                x="600"
                y="550"
                text-anchor="middle"
                font-weight="700"
                [attr.font-size]="courseSize()"
                [attr.font-family]="sans"
                [attr.fill]="palette.brand"
            >
                {{ item.courseTitle }}
            </text>
            <text
                x="600"
                y="592"
                text-anchor="middle"
                font-size="18"
                [attr.font-family]="sans"
                [attr.fill]="palette.muted"
            >
                {{ 'certificate.card.lessons' | transloco: { count: item.lessonsCount } }}
            </text>

            <text
                x="140"
                y="694"
                font-size="13"
                letter-spacing="2"
                [attr.font-family]="sans"
                [attr.fill]="palette.muted"
            >
                {{ 'certificate.card.issuedAt' | transloco }}
            </text>
            <text
                x="140"
                y="726"
                font-size="22"
                [attr.font-family]="sans"
                [attr.fill]="palette.ink"
            >
                {{ issuedAt() }}
            </text>
            <line
                x1="140"
                y1="744"
                x2="400"
                y2="744"
                stroke-width="1"
                [attr.stroke]="palette.soft"
            />

            <polygon
                stroke-width="1.5"
                [attr.points]="sealPoints"
                [attr.fill]="palette.paper"
                [attr.stroke]="palette.accent"
            />
            <circle
                cx="600"
                cy="712"
                r="44"
                fill="none"
                stroke-width="2"
                [attr.stroke]="palette.brand"
            />
            <circle
                cx="600"
                cy="712"
                r="37"
                fill="none"
                stroke-width="1"
                [attr.stroke]="palette.soft"
            />
            <path
                d="M584 713 L596 725 L618 700"
                fill="none"
                stroke-width="5"
                stroke-linecap="round"
                stroke-linejoin="round"
                [attr.stroke]="palette.brand"
            />

            <text
                x="1060"
                y="694"
                text-anchor="end"
                font-size="13"
                letter-spacing="2"
                [attr.font-family]="sans"
                [attr.fill]="palette.muted"
            >
                {{ 'certificate.card.code' | transloco }}
            </text>
            <text
                x="1060"
                y="726"
                text-anchor="end"
                font-size="22"
                letter-spacing="1"
                [attr.font-family]="mono"
                [attr.fill]="palette.ink"
            >
                {{ item.code }}
            </text>
            <line
                x1="800"
                y1="744"
                x2="1060"
                y2="744"
                stroke-width="1"
                [attr.stroke]="palette.soft"
            />

            @if (verifyUrl(); as url) {
                <text
                    x="600"
                    y="792"
                    text-anchor="middle"
                    font-size="14"
                    [attr.font-family]="sans"
                    [attr.fill]="palette.muted"
                >
                    {{ 'certificate.card.verify' | transloco: { url } }}
                </text>
            }
        </svg>
    `,
    styles: `
        :host {
            display: block;
        }

        .certificate-card {
            display: block;
            width: 100%;
            height: auto;
        }
    `,
})
export class CertificateCardComponent {
    private readonly languageStore = inject(LanguageStore);

    readonly certificate = input.required<Certificate>();
    /** Адрес публичной проверки — печатается внизу документа; null — не печатать */
    readonly verifyUrl = input<string | null>(null);

    private readonly sheet = viewChild.required<ElementRef<SVGSVGElement>>('sheet');

    protected readonly palette = PALETTE;
    protected readonly serif = SERIF;
    protected readonly sans = SANS;
    protected readonly mono = MONO;
    protected readonly issuer = injectDemoMode()
        ? 'COURSEHUB · DEMO'
        : CERTIFICATE_ISSUER.toUpperCase();
    protected readonly sealPoints = SEAL_POINTS;

    protected readonly nameSize = computed(() =>
        fitFontSize(this.certificate().recipientName, {
            maxWidth: 900,
            maxSize: 64,
            minSize: 28,
            charWidth: 0.55,
        }),
    );

    protected readonly courseSize = computed(() =>
        fitFontSize(this.certificate().courseTitle, {
            maxWidth: 960,
            maxSize: 36,
            minSize: 18,
            charWidth: 0.6,
        }),
    );

    protected readonly issuedAt = computed(() =>
        formatCertificateDate(this.certificate().issuedAt, this.languageStore.lang()),
    );

    /** <svg> документа — для выгрузки в PNG */
    element(): SVGSVGElement {
        return this.sheet().nativeElement;
    }
}

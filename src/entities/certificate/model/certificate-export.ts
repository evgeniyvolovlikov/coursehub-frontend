/**
 * Выгрузка SVG-сертификата в PNG без библиотек: SVG → Blob URL → <img> → <canvas>.
 * Работает потому, что в SVG сертификата нет внешних ресурсов и CSS-переменных:
 * цвета заданы атрибутами, шрифты — системные (веб-шрифты в <img> не подгружаются).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
/** 2× — чётко на ретине и при печати PNG */
const DEFAULT_SCALE = 2;

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.decoding = 'async';
        image.onload = (): void => resolve(image);
        image.onerror = (): void => reject(new Error('Не удалось отрисовать сертификат'));
        image.src = url;
    });
}

/** Самодостаточная разметка SVG: с xmlns и явными размерами из viewBox */
function serializeSvg(svg: SVGSVGElement): string {
    const { width, height } = svg.viewBox.baseVal;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', SVG_NS);
    clone.setAttribute('width', String(width));
    clone.setAttribute('height', String(height));
    return new XMLSerializer().serializeToString(clone);
}

export async function svgToPngBlob(svg: SVGSVGElement, scale = DEFAULT_SCALE): Promise<Blob> {
    const { width, height } = svg.viewBox.baseVal;
    const markup = serializeSvg(svg);
    const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
    try {
        const image = await loadImage(url);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas недоступен');
        context.scale(scale, scale);
        context.drawImage(image, 0, 0, width, height);
        return await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
                (blob) => (blob ? resolve(blob) : reject(new Error('Не удалось создать PNG'))),
                'image/png',
            );
        });
    } finally {
        URL.revokeObjectURL(url);
    }
}

/** Скачать Blob файлом: временная ссылка с download */
export function downloadBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
    // Отзыв сразу после click в Safari иногда обрывает загрузку
    setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Лист A4 альбомный без полей; SVG растягивается на всю страницу с сохранением пропорций */
const PRINT_CSS =
    '@page{size:A4 landscape;margin:0}' +
    'html,body{margin:0;height:100%}' +
    'svg{display:block;width:100%;height:100%}';

const escapeHtml = (value: string): string =>
    value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * Печать (и «Сохранить как PDF») только самого сертификата — в скрытом iframe.
 * Вектор, а не картинка: PDF получается чётким при любом масштабе. Глобальные
 * print-стили приложения не нужны. title — имя PDF-файла по умолчанию.
 */
export function printSvg(svg: SVGSVGElement, title: string): void {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    Object.assign(frame.style, {
        position: 'fixed',
        right: '0',
        bottom: '0',
        width: '0',
        height: '0',
        border: '0',
    });

    const remove = (): void => {
        setTimeout(() => frame.remove(), 0);
    };
    frame.addEventListener(
        'load',
        () => {
            const view = frame.contentWindow;
            if (!view) {
                remove();
                return;
            }
            view.addEventListener('afterprint', remove, { once: true });
            view.focus();
            view.print();
        },
        { once: true },
    );
    frame.srcdoc =
        '<!doctype html><html><head><meta charset="utf-8">' +
        `<title>${escapeHtml(title)}</title><style>${PRINT_CSS}</style></head>` +
        `<body>${serializeSvg(svg)}</body></html>`;
    document.body.append(frame);
}

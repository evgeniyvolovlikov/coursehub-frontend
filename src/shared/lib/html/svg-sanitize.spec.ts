import { describe, expect, it } from 'vitest';

import { stripSvgActiveContent } from './svg-sanitize';

describe('stripSvgActiveContent', () => {
    it('обычная иконка не меняется', () => {
        const icon =
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24v24H0z" stroke-width="2"/></svg>';
        expect(stripSvgActiveContent(icon)).toBe(icon);
    });

    it('вырезает script, foreignObject, обработчики и javascript:-ссылки', () => {
        const dirty =
            '<svg onload="x()"><script>alert(1)</script><path onclick=y d="M0 0"/><foreignObject><b/></foreignObject><a href="javascript:alert(1)">t</a></svg>';
        expect(stripSvgActiveContent(dirty)).toBe('<svg><path d="M0 0"/><a href="#">t</a></svg>');
    });
});

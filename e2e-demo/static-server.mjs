import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const securityHeaders = Object.fromEntries(
    config.headers
        .find((entry) => entry.source === '/(.*)')
        .headers.map(({ key, value }) => [key, value]),
);

const root = resolve('dist/coursehub-demo/browser');
const index = resolve(root, 'index.html');

// Fail immediately if the build output does not match the deployment contract.
await readFile(index);
const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.webp': 'image/webp',
};

createServer(async (req, res) => {
    try {
        const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        const file = resolve(root, `.${path}`);
        if (file !== root && !file.startsWith(root + sep)) {
            res.writeHead(403).end();
            return;
        }
        if (path === '/api' || path.startsWith('/api/')) {
            res.writeHead(404).end();
            return;
        }
        const target = extname(file) ? file : index;
        const body = await readFile(target);
        res.writeHead(200, {
            'Content-Type': mime[extname(target)] ?? 'application/octet-stream',
            ...securityHeaders,
        });
        res.end(body);
    } catch {
        res.writeHead(404).end();
    }
}).listen(4173, '127.0.0.1', () => {
    console.log(`Demo SPA: ${index} at http://127.0.0.1:4173`);
});

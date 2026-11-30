import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = 'dist/coursehub-demo';
const browser = join(root, 'browser');
const index = readFileSync(join(browser, 'index.html'), 'utf8');

const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
const policy = config.headers
    .find((entry) => entry.source === '/(.*)')
    ?.headers.find((header) => header.key === 'Content-Security-Policy')?.value;
const checks = [
    [policy?.includes("connect-src 'none'"), 'Demo must block all fetch/XHR connections'],
    [policy?.includes("form-action 'none'"), 'Demo must block native form submissions'],
    [
        !/<script\b(?![^>]*\bsrc=)[^>]*>\s*\S/i.test(index),
        'Inline executable scripts are forbidden',
    ],
    [existsSync(join(browser, 'demo-theme.js')), 'Local theme bootstrap is missing'],
    [index.includes('CourseHub'), 'HTML must identify CourseHub'],
    [index.includes('noindex, nofollow'), 'Demo must be excluded from indexing'],
    [!index.includes('ngalg.dev'), 'HTML must not reference the original site'],
    [!existsSync(join(root, 'server')), 'Demo must not contain an SSR server'],
    [!existsSync(join(browser, 'images', 'author.webp')), 'Original author photo in demo'],
    [!existsSync(join(browser, 'images', 'articles')), 'Original article assets in demo'],
    [!existsSync(join(browser, 'icons', 'ngalg-logo.svg')), 'Original logo in demo'],
];

const failures = checks.filter(([passed]) => !passed);
if (failures.length > 0) {
    for (const [, message] of failures) console.error(message);
    process.exitCode = 1;
} else {
    console.info('CourseHub demo artifact checks passed');
}

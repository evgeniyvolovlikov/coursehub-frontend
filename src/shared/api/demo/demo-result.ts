export interface DemoResult {
    status: number;
    body: unknown;
}

export const ok = (body: unknown, status = 200): DemoResult => ({ status, body });
export const error = (status: number, message: string): DemoResult => ({
    status,
    body: { statusCode: status, error: message, message, timestamp: new Date().toISOString() },
});
export const missing = (): DemoResult => error(404, 'Not Found');
export const denied = (): DemoResult => error(403, 'Forbidden');
export const unauthorized = (): DemoResult => error(401, 'Unauthorized');
export const conflict = (): DemoResult => error(409, 'Invalid course state');
export const invalid = (): DemoResult => error(400, 'Invalid course data');

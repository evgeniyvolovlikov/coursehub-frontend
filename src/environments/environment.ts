import { Environment } from '../shared/config/environment.config';

export const environment: Environment = {
    production: true,
    apiUrl: '/api',
    // Резервный адрес для сборки без SITE_URL; на своём сервере задайте реальный домен.
    siteUrl: 'https://example.com',
};

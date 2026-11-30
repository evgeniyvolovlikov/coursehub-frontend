import type { Observable } from 'rxjs';
import { of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { UserStore } from '@entities/user';

/**
 * Единая точка подготовки сессии перед проверкой доступа.
 *
 * - сессия уже загружена: мгновенный результат, без запроса;
 * - не загружена: один запрос GET /api/profile/me (дубли делятся через share в UserStore);
 * - ошибка: load() уже не пробрасывает (401/403 -> гость, сеть -> loaded=false),
 *   но catchError оставлен как страховка от регрессий в UserStore.
 *
 * ВАЖНО: никогда не пробрасываем ошибку дальше. Ошибка в guard'е прерывает
 * навигацию без редиректа — пользователь остаётся на пустой странице.
 * 401 «cookie протухла» — это штатный сценарий (бекенд не даёт refresh-токен:
 * через 7 дней пользователь просто становится гостем), а не авария.
 */
export function ensureUserLoaded(store: UserStore): Observable<boolean> {
    if (store.isLoaded()) {
        return of(store.isAuthenticated());
    }

    return store.load().pipe(
        map(() => store.isAuthenticated()),
        catchError(() => of(false)),
    );
}

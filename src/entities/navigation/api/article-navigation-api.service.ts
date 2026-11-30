import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    CategoryEntity,
    CreateCategoryDto,
    CreateSectionDto,
    NavCategoryEntitySchema,
    NavSectionEntitySchema,
    NavigationSection,
    NavigationTreeSchema,
    SectionEntity,
    UpdateCategoryDto,
    UpdateSectionDto,
} from '@shared/api/contracts';

/**
 * Stateless API-слой.
 * БЫЛО: BehaviorSubject + shareReplay(refCount) + refresh() внутри сервиса — кэш жил
 * одновременно в API и в сторе (флаг `loaded`), и refresh() без подписчиков терялся.
 * СТАЛО: сервис только описывает HTTP-контракт, состоянием владеет NavigationStore.
 */
@Injectable({ providedIn: 'root' })
export class ArticleNavigationApiService extends BaseApiService {
    /** GET /api/articles/navigation-tree — только PUBLISHED, сортировка orderIndex/createdAt */
    getTree(): Observable<NavigationSection[]> {
        return this.get(ApiPaths.ARTICLES.NAVIGATION_TREE, NavigationTreeSchema);
    }

    createSection(dto: CreateSectionDto): Observable<SectionEntity> {
        return this.post(ApiPaths.NAVIGATION.SECTIONS, dto, NavSectionEntitySchema);
    }

    updateSection(id: string, dto: UpdateSectionDto): Observable<SectionEntity> {
        return this.patch(ApiPaths.NAVIGATION.SECTION(id), dto, NavSectionEntitySchema);
    }

    /** 204 */
    deleteSection(id: string): Observable<void> {
        return this.delete(ApiPaths.NAVIGATION.SECTION(id));
    }

    createCategory(dto: CreateCategoryDto): Observable<CategoryEntity> {
        return this.post(ApiPaths.NAVIGATION.CATEGORIES, dto, NavCategoryEntitySchema);
    }

    updateCategory(id: string, dto: UpdateCategoryDto): Observable<CategoryEntity> {
        return this.patch(ApiPaths.NAVIGATION.CATEGORY(id), dto, NavCategoryEntitySchema);
    }

    /** 204 */
    deleteCategory(id: string): Observable<void> {
        return this.delete(ApiPaths.NAVIGATION.CATEGORY(id));
    }
}

import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import { UpdateProfileDto, UserProfile, UserProfileSchema } from '@shared/api/contracts';

@Injectable({ providedIn: 'root' })
export class UserApiService extends BaseApiService {
    /** GET /api/profile/me — 401 без cookie */
    getMyProfile(): Observable<UserProfile> {
        return this.get(ApiPaths.PROFILE.ME, UserProfileSchema);
    }

    /**
     * PATCH /api/profile/me — частичное обновление.
     * БЫЛО: отдельный updateUsername() дублировал этот же вызов.
     */
    updateMyProfile(dto: UpdateProfileDto): Observable<UserProfile> {
        return this.patch(ApiPaths.PROFILE.ME, dto, UserProfileSchema);
    }
}

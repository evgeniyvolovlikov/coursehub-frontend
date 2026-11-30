export interface ApiErrorResponse {
    statusCode: number;
    error: string;
    message: string;
    timestamp: string;
}

export type ApiErrorName =
    | 'ArticleNotFoundException'
    | 'ArticleAlreadyExistsException'
    | 'AccessDeniedException'
    | 'CategoryAlreadyExistsException'
    | 'SectionAlreadyExistsException'
    | 'CourseNotFoundException'
    | 'CourseAlreadyExistsException'
    | 'CourseSectionNotFoundException'
    | 'CourseSectionAlreadyExistsException'
    | 'LessonNotFoundException'
    | 'CourseAccessDeniedException'
    | 'ProfileNotFoundException'
    | 'UserAlreadyExistsException'
    | 'UnauthorizedException'
    | 'InternalServerError';

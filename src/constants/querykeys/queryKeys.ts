import type { TClubListParams, TClubRequestStatus } from '@/types/club/TClub';

export const QUERY_KEYS = {
  // 비회원 오늘의 사건. 진행은 브라우저의 암호화 토큰으로만 이어진다.
  MYSTERY_GUEST_TODAY: ['mystery', 'today', 'guest'] as const,
  MYSTERY_ROOT: ['mystery'] as const,
  MYSTERY_TODAY: (memberId: number | null) => ['mystery', 'today', memberId] as const,
  // 울타리치기 통계는 로그인 회원만 있고, 계정 전환 때 섞이지 않도록 회원 ID를 키에 넣는다.
  FENCE_ROOT: ['fence'] as const,
  FENCE_STATISTICS: (memberId: number | null) => ['fence', 'statistics', memberId] as const,
  MANDALART_ROOT: ['mandalart'] as const,
  MANDALART: (memberId: number | null) => ['mandalart', 2027, memberId] as const,
  SOCIAL_ACCOUNTS: ['users', 'me', 'social-accounts'] as const,
  SOCIAL_FLOW: ['auth', 'social-flow'] as const,
  GET_USER_INFO: ['users', 'me'] as const,
  SCHOOL_EMAIL_VERIFICATION: ['users', 'me', 'school-email-verification'] as const,
  GET_USER_REPORTS: ['users', 'me', 'reports'] as const,
  // 내 포인트. 적립은 활동 뒤 서버에서 비동기로 반영되므로 화면을 열 때마다 다시 받는다.
  GET_POINT_SUMMARY: ['points', 'me'] as const,
  GET_POINT_HISTORIES: ['points', 'me', 'histories'] as const,
  // 졸업 판정 리포트(요약·영역상세)를 한 번에 무효화하기 위한 접두사 키.
  REPORTS_ROOT: ['reports'] as const,
  GET_REPORT_DEPARTMENTS: ['reports', 'departments'] as const,
  GET_REPORT_SUMMARY: ['reports', 'summary'] as const,
  GET_REPORT_BY_COURSE_TYPE: (courseType: string) => ['reports', { courseType }] as const,
  // 수강 로드맵. 성적표를 바꾸거나 계정을 바꾸면 리포트와 함께 버려지도록 같은 접두사 아래에 둔다.
  GET_ROADMAP: ['reports', 'roadmap'] as const,
  GET_ROADMAP_DEPARTMENTS: ['reports', 'roadmap-departments'] as const,
  GET_ROADMAP_RECOMMENDATIONS: ['reports', 'roadmap-recommendations'] as const,
  // 동글맵 장소. 등록·수정 후 이 접두사로 목록과 상세를 함께 무효화한다.
  PLACES_ROOT: ['places'] as const,
  GET_PLACES: ['places', 'list'] as const,
  GET_PLACE_DETAIL: (placeId: number) => ['places', 'detail', placeId] as const,
  GET_PLACE_REVIEWS: (placeId: number) => ['places', 'reviews', placeId] as const,
  GET_PLACE_BOOKMARKS: ['places', 'bookmarks'] as const,
  // 동아리. 등록·수정·모집 저장 후 이 접두사로 목록·상세·내 요청을 함께 무효화한다.
  CLUBS_ROOT: ['clubs'] as const,
  CLUBS_BY_FAVORITES: ['clubs', 'list', { sort: 'FAVORITES' }] as const,
  GET_CLUBS: (params: TClubListParams) => ['clubs', 'list', params] as const,
  GET_CLUB_DETAIL: (clubId: number) => ['clubs', 'detail', clubId] as const,
  GET_MY_CLUB_REQUESTS: ['clubs', 'my-requests'] as const,
  GET_MY_CLUB_REQUEST: (requestId: number) => ['clubs', 'my-requests', requestId] as const,
  GET_CLUB_BANNERS: ['clubs', 'banners'] as const,
  GET_CLUB_FAVORITES: ['clubs', 'favorites'] as const,
  // 관리자 동아리 관리. CLUBS_ROOT 아래에 두어 승인·저장 후 공개 화면과 함께 무효화한다.
  ADMIN_CLUB_REQUESTS: (status: TClubRequestStatus | null) => ['clubs', 'admin', 'requests', status] as const,
  ADMIN_CLUBS: (keyword: string) => ['clubs', 'admin', 'clubs', keyword] as const,
  ADMIN_CLUB_DETAIL: (clubId: number) => ['clubs', 'admin', 'detail', clubId] as const,
  ADMIN_CLUB_BANNERS: ['clubs', 'admin', 'banners'] as const,
  GET_NOTIFICATIONS: ['notifications', 'list'] as const,
  GET_NOTIFICATION_SETTINGS: ['notifications', 'settings'] as const,
  // 이 브라우저의 알림 구독 여부(서버 값이 아님)
  DEVICE_PUSH: ['notifications', 'device'] as const,
  GET_CAMPUS_TODAY: ['campus', 'today'] as const,
  GET_ESCALATORS: ['commute', 'escalators'] as const,
  FAQS_ROOT: ['faqs'] as const,
  GET_FAQS: (tag: string | null) => ['faqs', { tag }] as const,
  ADMIN_ROOT: ['admin'] as const,
  // 신고 관리. 처리·정지 후 목록·상세·회원을 한 번에 무효화하기 위한 접두사 키.
  ADMIN_REPORTS_ROOT: ['admin', 'reports'] as const,
  GET_ADMIN_REPORTS: (target: 'places' | 'reviews', filters: object) => ['admin', 'reports', target, filters] as const,
  GET_ADMIN_REPORT: (target: 'places' | 'reviews', reportId: number) =>
    ['admin', 'reports', target, 'detail', reportId] as const,
  GET_ADMIN_MEMBERS: (filters: object) => ['admin', 'reports', 'members', filters] as const,
  GET_ADMIN_MEMBER: (memberId: number) => ['admin', 'reports', 'members', 'detail', memberId] as const,
  GET_ADMIN_MEMBER_POINTS: (memberId: number) => ['admin', 'reports', 'members', 'points', memberId] as const,
  GET_ADMIN_PLACE: (placeId: number) => ['admin', 'reports', 'place-detail', placeId] as const,
  // 신고 관리 하단 전체 목록. 처리 후 ADMIN_REPORTS_ROOT 무효화에 함께 갱신되도록 같은 뿌리에 둔다.
  GET_ADMIN_PLACE_LIST: (filters: object) => ['admin', 'reports', 'place-list', filters] as const,
  GET_ADMIN_REVIEW_LIST: (filters: object) => ['admin', 'reports', 'review-list', filters] as const,
  GET_ADMIN_AREA_TYPES: ['admin', 'area-types'] as const,
  // 관리자 과목 분류 조회를 필터별로 캐시하고, 저장 후에는 이 접두사로 한 번에 무효화한다.
  ADMIN_COURSE_CLASSIFICATIONS_ROOT: ['admin', 'course-classifications'] as const,
  GET_ADMIN_COURSE_CLASSIFICATIONS: (filters: object) => ['admin', 'course-classifications', filters] as const,
  GET_ADMIN_RULE_TYPES: ['admin', 'rule-types'] as const,
  GET_ADMIN_COLLEGES: ['admin', 'colleges'] as const,
  ADMIN_DEPARTMENTS_ROOT: ['admin', 'departments'] as const,
  GET_ADMIN_DEPARTMENTS: (collegeId?: number) => ['admin', 'departments', { collegeId }] as const,
  ADMIN_GRADUATION_RULES_ROOT: ['admin', 'graduation-rules'] as const,
  GET_ADMIN_GRADUATION_RULES: (filters: object) => ['admin', 'graduation-rules', filters] as const,
  ADMIN_REQUIREMENT_SETS_ROOT: ['admin', 'requirement-sets'] as const,
  GET_ADMIN_REQUIREMENT_SETS: (filters: object) => ['admin', 'requirement-sets', filters] as const,
  GET_ADMIN_REQUIREMENT_SET_DETAIL: (id: number) => ['admin', 'requirement-sets', id] as const,
} as const;

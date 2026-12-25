/** [공통 > 분석] 원본 키를 유지하는 한국어 표시 사전 */
import { FEATURES } from '@/constants/features';

export const PAGE_NAMES: Record<string, string> = {
  '/': '홈',
  ...(FEATURES.AWARDS ? { '/awards': '2026 올해의 어워즈' } : {}),
  '/login': '로그인',
  '/login/callback': '로그인 처리',
  '/faq': '자주 묻는 질문',
  '/upload': '성적표 업로드',
  '/graduation': '나의 학업 리포트',
  '/roadmap': '나의 수강 로드맵',
  '/onboarding': '회원 정보 입력',
  '/my-page': '마이페이지',
  '/my-page/profile': '프로필 관리',
  '/my-page/school-email-verification': '학교 이메일 인증',
  '/my-page/academic-records': '학업 정보 관리',
  '/my-page/points': '포인트 내역',
  '/my-page/notifications': '알림 설정',
  '/notifications': '알림',
  '/curriculum': '커리큘럼',
  '/map': '동글맵',
  // 장소별 주소(/map/places/{id})는 하나의 화면으로 묶어 부른다. 실제 주소는 page_path에 그대로 남는다.
  '/map/places/:placeId': '동글맵 장소',
  '/mystery': '정각원의 비밀',
  '/clubs': '동아리 쇼핑',
  // 동아리별 주소(/clubs/{id})는 하나의 화면으로 묶어 부른다. 실제 주소는 page_path에 그대로 남는다.
  '/clubs/:clubId': '동아리 상세',
  '/clubs/register': '신규 동아리 등록',
  '/clubs/edit': '동아리 정보 수정',
  '/clubs/recruitment': '동아리 모집 등록',
  '/clubs/requests/edit': '동아리 요청 다시 보내기',
  '/games': '미니 게임',
  '/slitherlink': '울타리치기 · 슬리더링크 퍼즐 게임',
  '/404': '페이지를 찾을 수 없음',
  '/admin': '관리자',
  '/admin/course-classifications': '관리자 과목 관리',
  '/admin/graduation-requirements': '관리자 졸업 요건 관리',
  '/admin/faqs': '관리자 FAQ 관리',
  '/admin/report-preview': '관리자 PDF 리포트 테스트',
  '/admin/reports': '관리자 신고 관리',
  '/admin/clubs': '관리자 동아리 관리',
  '/admin/clubs/register': '관리자 동아리 임시 등록',
  '/admin/clubs/edit': '관리자 동아리 정보 수정',
};
export const EVENT_NAMES = {
  awards_banner_click: '올해의 어워즈 배너 선택',
  awards_picker_view: '어워즈 수상 부문 도달',
  awards_poster_view: '어워즈 포스터 도달',
  awards_actions_view: '어워즈 저장과 공유 버튼 도달',
  awards_chip_click: '어워즈 칩 누름',
  awards_category_changed: '어워즈 추가한 부문',
  awards_category_removed: '어워즈 개별 해제한 부문',
  awards_limit_reached: '어워즈 여섯 부문 초과 선택 시도',
  awards_clear_all: '어워즈 부문 전체 해제',
  awards_save_incomplete: '미완성 어워즈 저장 시도',
  awards_share_incomplete: '미완성 어워즈 공유 시도',
  awards_link_click: '어워즈 링크 공유 선택',
  awards_link_copied: '어워즈 링크 복사 완료',
  awards_link_failed: '어워즈 링크 자동 복사 실패',
  awards_chip_used: '어워즈 처음 저장 또는 공유를 요청한 여섯 부문',
  awards_photo_open: '어워즈 사진 선택창 열기',
  awards_photo_edit: '어워즈 사진 재편집 시작',
  awards_photo_apply: '어워즈 사진 적용',
  awards_photo_cancel: '어워즈 사진 편집 취소',
  awards_photo_remove: '어워즈 사진 삭제',
  awards_started: '어워즈 첫 사진 적용',
  awards_completed: '어워즈 포스터 최초 완성',
  awards_save_click: '어워즈 이미지 저장 요청',
  awards_save_started: '어워즈 브라우저에 다운로드 요청 전달',
  awards_save_preview: '어워즈 저장용 사진 새 탭 열기',
  awards_save_failed: '어워즈 저장 요청 실패',
  awards_share_click: '어워즈 소셜 공유 요청',
  awards_share_handoff: '어워즈 기기 공유 호출 완료',
  awards_share_cancelled: '어워즈 공유 중단',
  awards_share_failed: '어워즈 공유 실패',
  awards_share_unsupported: '어워즈 이미지 공유 미지원',
  awards_share_link_handoff: '어워즈 초대 문구 공유창 전달',
  awards_share_link_cancelled: '어워즈 초대 문구 공유 취소',
  awards_share_link_copied: '어워즈 소셜 버튼 초대 문구 복사',
  awards_share_copy_failed: '어워즈 소셜 버튼 초대 문구 복사 실패',
  awards_share_link_unsupported: '어워즈 초대 문구 공유 미지원',
  awards_share_link_failed: '어워즈 초대 문구 공유 실패',
  awards_next_page: '어워즈 다음 화면 도착',
  awards_visible_10s: '어워즈 화면 10초 이상 보기',
  awards_visible_30s: '어워즈 화면 30초 이상 보기',
  awards_visible_60s: '어워즈 화면 1분 이상 보기',
  awards_visible_180s: '어워즈 화면 3분 이상 보기',
  mystery_viewed: '정각원의 비밀 진입',
  mystery_guess_submitted: '추리 제출',
  mystery_clue_revealed: '추리 단서 공개',
  mystery_completed: '오늘의 추리 종료',
  mystery_login_click: '추리 게임 로그인 유도 클릭',
  mystery_shared: '추리 결과 텍스트 복사',
  mystery_link_copied: '추리 게임 링크 복사',
  mystery_sound_toggled: '정각원의 비밀 소리 켜기·끄기',
  game_select: '미니 게임 선택',
  fence_viewed: '울타리치기 진입',
  fence_started: '울타리치기 판 시작',
  fence_hint_used: '울타리치기 힌트 사용',
  fence_completed: '울타리치기 판 완성',
  fence_login_click: '울타리치기 로그인 유도 클릭',
  fence_link_copied: '울타리치기 게임 링크 복사',
  fence_new_game: '울타리치기 새 판 요청',
  fence_cleared: '울타리치기 전체 지우기',
  fence_abandoned: '울타리치기 판 중도 이탈',
  fence_help_opened: '울타리치기 게임 방법 열기',
  fence_stats_opened: '울타리치기 내 기록 열기',
  fence_sound_toggled: '울타리치기 소리 켜기·끄기',
  fence_shared: '울타리치기 기록 공유',
  page_view: '화면 조회',
  start_click: '홈 시작 버튼 클릭',
  nav_menu_open: '모바일 메뉴 열기',
  nav_click: '메뉴 선택',
  notification_click: '알림 버튼 누르기',
  notification_open: '받은 알림 열기',
  notification_setting_change: '알림 설정 바꾸기',
  theme_change: '화면 모드 바꾸기',
  install_guide_open: '홈 화면에 추가 안내 표시',
  install_click: '홈 화면에 추가 누르기',
  install_complete: '홈 화면에 추가 완료',
  home_card_click: '새 홈 카드 선택',
  escalator_report: '에스컬레이터 상태 제보',
  home_character_touch: '새 홈 캐릭터 누르기',
  transcript_notice_shown: '성적표 확인 안내 표시',
  transcript_notice_confirm: '성적표 확인 안내에서 학업정보 수정 선택',
  login_click: '로그인 버튼 클릭',
  login_success: '로그인 성공',
  login_failure: '로그인 실패',
  // 제출 이전 단계: 선택창 열기 → 정상 PDF 선택(또는 취소) → 제출 시작. 검증 차단은 error_shown 파라미터로 구분한다.
  pdf_upload_ndrims_click: '성적표 업로드 화면 nDRIMS 바로가기 클릭',
  pdf_upload_guide_click: '성적표 업로드 화면 다운로드 방법 보기 클릭',
  pdf_upload_picker_open: '성적표 파일 선택창 열기',
  pdf_upload_picker_cancel: '성적표 파일 선택 취소',
  pdf_upload_file_selected: '성적표 PDF 파일 선택 완료',
  pdf_upload_file_remove: '성적표 선택한 파일 삭제',
  pdf_upload_start: '성적표 제출 시작',
  pdf_upload: '성적표 처리·저장 성공',
  pdf_upload_failure: '성적표 제출·처리 실패',
  graduation_check: '졸업 리포트 요약 표시',
  graduation_report_complete: '졸업 리포트 하단 노출',
  error_shown: '오류 안내 표시',
  onboarding_complete: '회원 정보 입력 완료',
  academic_records_edit: '수강 내역 수정',
  school_email_code_sent: '학교 이메일 인증 코드 발송 성공',
  school_email_code_queued: '학교 이메일 인증 코드 발송 접수',
  school_email_delivery_failure: '학교 이메일 인증 메일 발송 실패',
  school_email_code_resent: '학교 이메일 인증 코드 재발송 성공',
  school_email_verification_start: '학교 이메일 인증 확인 시작',
  school_email_verification_success: '학교 이메일 인증 성공',
  school_email_verification_failure: '학교 이메일 인증 실패',
  report_area_tab_click: '리포트 영역 탭 선택',
  report_grade_toggle: '리포트 성적 보기 전환',
  roadmap_course_add: '수강 로드맵 과목 담기',
  roadmap_autofill: '수강 로드맵 남은 요건 자동으로 나누기',
  roadmap_reset: '수강 로드맵 초기화',
  roadmap_department_select: '수강 로드맵 신입생 학과 선택과 변경',
  report_department_change: '학업 정보 관리 졸업 요건 기준 학과 변경',
  unsupported_major_notice: '판정 정확도 유의사항 표시',
  place_category_select: '동글맵 카테고리 칩 선택',
  place_sub_filter_select: '동글맵 세부 칩 선택',
  place_select: '동글맵 장소 선택',
  place_list_open: '동글맵 장소 목록 열기',
  place_list_expand: '동글맵 장소 목록 끝까지 펼치기',
  place_list_close: '동글맵 장소 목록 접기',
  place_list_select: '동글맵 장소 목록에서 장소 선택',
  place_detail_expand: '동글맵 장소 정보 끝까지 펼치기',
  place_detail_close: '동글맵 장소 정보 닫기',
  place_shared: '동글맵 장소 공유',
  place_bookmark_toggle: '동글맵 장소 북마크 누르기',
  place_bookmarks_open: '동글맵 북마크 목록 열기',
  place_register_start: '동글맵 장소 등록 시작',
  place_register_complete: '동글맵 장소 등록 완료',
  place_duplicate_shown: '동글맵 중복 장소 안내 표시',
  place_edit_start: '동글맵 장소 정보 수정 시작',
  place_edit_complete: '동글맵 장소 정보 수정 완료',
  place_edit_conflict_shown: '동글맵 장소 정보 수정 충돌 안내 표시',
  place_report_start: '동글맵 장소 신고 시작',
  place_report_submit: '동글맵 장소 신고 제출',
  place_review_write_start: '동글맵 리뷰 작성 시작',
  place_review_submit: '동글맵 리뷰 작성 완료',
  place_review_edit: '동글맵 리뷰 수정 완료',
  place_review_delete: '동글맵 리뷰 삭제',
  place_review_report_submit: '동글맵 리뷰 신고 제출',
  student_verification_shown: '학생 인증 안내 표시',
  map_onboarding_shown: '동글맵 튜토리얼 표시',
  map_onboarding_complete: '동글맵 튜토리얼 시작하기 선택',
  map_help_opened: '동글맵 사용 설명 다시 보기',
  map_campus_move: '동글맵 학교로 이동',
  map_my_location: '동글맵 내 위치로 이동',
  map_my_location_failed: '동글맵 내 위치 확인 실패',
  student_verification_select: '학생 인증 안내에서 인증 방법 선택',
  club_select: '동아리 상세 열기',
  club_banner_click: '동아리 배너 클릭',
  club_favorite_toggle: '동아리 찜 누르기',
  club_favorites_view: '찜한 동아리 모아보기 전환',
  club_filter_select: '동아리 필터 선택',
  club_sort_select: '동아리 정렬 변경',
  club_apply_link_click: '동아리 관련 링크 클릭',
  club_shared: '동아리 상세 공유',
  club_requests_open: '동아리 내 요청 내역 열기',
  club_guide_shown: '동아리 쇼핑 사용 설명 첫 방문 자동 표시',
  club_guide_open: '동아리 쇼핑 사용 설명 열기',
  club_guide_complete: '동아리 쇼핑 사용 설명 끝까지 보기',
  club_register_start: '동아리 등록 시작',
  club_register_complete: '동아리 등록 요청 완료',
  club_edit_start: '동아리 정보 수정 시작',
  club_edit_complete: '동아리 정보 수정 완료',
  club_recruitment_start: '동아리 모집 등록 시작',
  club_recruitment_complete: '동아리 모집 등록 완료',
  club_request_resubmit_start: '동아리 요청 다시 보내기 시작',
  club_request_resubmit_complete: '동아리 요청 다시 보내기 완료',
  login_prompt_shown: '비회원 로그인 유도 표시(동글맵·동아리)',
  login_prompt_clicked: '비회원 로그인 유도 클릭(동글맵·동아리)',
  // 실사용자 웹 성능. 처음 연 화면(vital_page) 기준, 값(metric_value)은 반올림한 ms(CLS는 1000배).
  web_vital_lcp: '웹 성능 LCP(가장 큰 요소 표시)',
  web_vital_inp: '웹 성능 INP(입력 반응)',
  web_vital_cls: '웹 성능 CLS(화면 밀림)',
  web_vital_fcp: '웹 성능 FCP(첫 내용 표시)',
  web_vital_ttfb: '웹 성능 TTFB(첫 응답)',
} as const;
export type TAnalyticsEvent = keyof typeof EVENT_NAMES;
// 메뉴 선택(nav_click)의 메뉴 이름과 위치. 화면 이동 방식을 바꿔도 같은 이벤트로 비교하도록 위치만 늘린다.
// top: 화면 위 고정 메뉴(로고 포함), drawer: 모바일 햄버거 메뉴, bottom_bar: 모바일 바텀바, study_tabs: 학업 화면 위 전환 탭, my_page: 마이페이지 안 메뉴.
export const NAV_TARGETS = [
  'home',
  'graduation',
  'roadmap',
  'academic_records',
  'map',
  'clubs',
  'games',
  'faq',
  'awards',
  'support',
  'instagram',
  'my_page',
  'eclass',
  'ndrims',
  'dream_path',
  'school_notice',
] as const;
export type TNavTarget = (typeof NAV_TARGETS)[number];
// 동글맵 장소를 연 곳(지도 핀, 장소 목록, 북마크 목록)
export const PLACE_OPEN_SOURCES = ['pin', 'list', 'bookmarks'] as const;
export type TPlaceOpenSource = (typeof PLACE_OPEN_SOURCES)[number];
// 동글맵 시트를 움직인 방법. panel은 PC 왼쪽 패널의 숨기기 손잡이다.
export const PLACE_SHEET_METHODS = [
  'handle',
  'drag',
  'close_button',
  'bookmark_button',
  'campus_button',
  'panel',
] as const;
export type TPlaceSheetMethod = (typeof PLACE_SHEET_METHODS)[number];
// 동글맵 시트 높이(열기와 펼치기는 바뀐 뒤, 접기와 닫기는 바뀌기 전). panel은 PC 왼쪽 패널이다.
export const PLACE_SHEET_STAGES = ['half', 'full', 'panel'] as const;
export const NAV_AREAS = ['top', 'drawer', 'bottom_bar', 'study_tabs', 'study_shortcuts', 'my_page'] as const;
export type TNavArea = (typeof NAV_AREAS)[number];

// home_card_click의 home_card. 새 홈에서 누른 카드 이름만 보낸다.
export const HOME_CARDS = [
  'graduation',
  'mystery',
  'fence',
  'club',
  'escalator',
  'meal',
  'weather',
  'schedule',
  'library',
] as const;
export type THomeCard = (typeof HOME_CARDS)[number];
// 로드맵에 과목을 담은 방법. button: 담기 버튼, pick: 학기 선택 창, drag: 끌어다 놓기, recommend: 동글인들의 선택.
export const ROADMAP_ADD_METHODS = ['button', 'pick', 'drag', 'recommend'] as const;
export type TRoadmapAddMethod = (typeof ROADMAP_ADD_METHODS)[number];
// 학과 선택 방식. first: 신입생의 첫 선택, change: 변경, restore: 성적표의 원래 학과로 되돌리기. 학과명은 보내지 않는다.
export const DEPARTMENT_CHANGE_TYPES = ['first', 'change', 'restore'] as const;
export type TDepartmentChangeType = (typeof DEPARTMENT_CHANGE_TYPES)[number];
export type TTranscriptNoticeParams = {
  attempt_id: string;
  notice_reason: 'credit_gap' | 'grade_review' | 'both';
  credit_gap: number;
  grade_review_count: number;
};
// 성적표 파일 검증에 막힌 단계(파일 선택 직후·제출 버튼)와 이유. 파일명·크기 등 파일 정보는 보내지 않는다.
export const PDF_CHECK_STAGES = ['select', 'submit'] as const;
export type TPdfCheckStage = (typeof PDF_CHECK_STAGES)[number];
export const PDF_INVALID_REASONS = ['not_pdf', 'empty_file'] as const;
export type TPdfInvalidReason = (typeof PDF_INVALID_REASONS)[number];
// 성적표는 저장됐지만 졸업 리포트를 판정할 수 없는 이유(GRADUATION404_2의 세부 사유).
export const REPORT_BLOCK_REASONS = ['department_unresolved', 'requirement_missing'] as const;
export type TReportBlockReason = (typeof REPORT_BLOCK_REASONS)[number];
export const ERROR_SOURCES = [
  'awards',
  'login',
  'transcript_upload',
  'graduation',
  'roadmap',
  'report_gate',
  'authentication',
  'profile',
  'school_email_verification',
  'onboarding',
  'academic_records',
  'points',
  'donggle_map',
  'mystery',
  'club',
  'fence',
  'mutation',
  'not_found',
  'server',
  'render',
] as const;
export type TErrorSource = (typeof ERROR_SOURCES)[number];
// BE 응답 봉투의 오류 코드(접두어 + HTTP 상태 + 순번). 새 BE 오류 접두어가 생기면 여기에 함께 추가한다.
export const BACKEND_ERROR_CODE_PATTERN =
  /^(?:AUTH|CLUB|COMMON|COMMUTE|CURRICULUM|EMAIL|FENCE|GRADUATION|IMAGE|MYSTERY|PLACE|ROADMAP|SUPPORT|TRANSCRIPT|USER|VALID)\d{3}_\d{1,2}$/;
// FE가 직접 붙이는 오류 코드(응답 없음·화면 오류 등).
export const FRONTEND_ERROR_CODES = [
  'AWARDS_PHOTO',
  'AWARDS_EXPORT',
  'AWARDS_SHARE',
  'NETWORK_ERROR',
  'UNKNOWN_ERROR',
  'INVALID_PDF',
  'LOGIN_FAILED',
  'MISSING_TOKEN',
  'MEMBER_SUSPENDED',
  'USER_CHECK_FAILED',
  'RENDER_ERROR',
  'NOT_FOUND',
  'VALIDATION_ERROR',
] as const;
// error_shown 공통 파라미터. 세부 사유는 해당 오류에서만 붙인다.
export type TAnalyticsErrorParams = {
  error_source: TErrorSource;
  code: string;
  status: number;
  pdf_check_stage?: TPdfCheckStage;
  pdf_invalid_reason?: TPdfInvalidReason;
  report_block_reason?: TReportBlockReason;
};

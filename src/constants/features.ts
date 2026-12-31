/**
 * [공통 > 기능 플래그] 아직 출시하지 않은 서비스를 운영 화면에서 숨긴다.
 * - 새 서비스: FEATURES에 `이름: readFlag(import.meta.env.VITE_FEATURE_이름, false)`를 추가하고
 *   라우트·진입 링크·홈 노출을 FEATURES.이름으로 함께 감싼다. (Vite는 정적으로 쓴 env 이름만 치환하므로 이름을 직접 적는다)
 * - 로컬·QA: `.env.local` 등에 `VITE_FEATURE_이름=true`로 켠다.
 * - 출시: 마지막 PR에서 기본값을 true로 바꾸고, 안정화 뒤 플래그와 분기를 지운다.
 */

import { readFlag, seasonalFeatures } from './seasonalFeatures';

export { readFlag };

/** 현재 개발 중인 서비스 플래그 목록. 출시된 서비스는 두지 않는다. */
export const FEATURES = {
  SOCIAL_LOGIN: readFlag(import.meta.env.VITE_FEATURE_SOCIAL_LOGIN, true),
  GOOGLE_LOGIN: readFlag(import.meta.env.VITE_FEATURE_GOOGLE_LOGIN, true),
  NAVER_LOGIN: readFlag(import.meta.env.VITE_FEATURE_NAVER_LOGIN, true),
  // 어워즈와 만다라트 기본값은 검색 Worker도 쓰는 seasonalFeatures.ts에서 전환한다.
  ...seasonalFeatures(import.meta.env.VITE_FEATURE_AWARDS, import.meta.env.VITE_FEATURE_MANDALART),
  // 수강 로드맵: 페이지 아이콘과 메뉴, /roadmap 화면, 학업 정보 관리의 졸업 요건 기준 학과 변경
  ROADMAP: readFlag(import.meta.env.VITE_FEATURE_ROADMAP, true),
  // 새 디자인: 둥근 카드, 다크 모드, 로그인 회원 홈
  REDESIGN: readFlag(import.meta.env.VITE_FEATURE_REDESIGN, false),
  // 모바일 바텀바: 상단 로고와 햄버거 메뉴 대신 아래 탭 5개와 알림 버튼
  BOTTOM_BAR: readFlag(import.meta.env.VITE_FEATURE_BOTTOM_BAR, false),
  // 웹앱: 새 로고와 심볼, 홈 화면에 추가 안내와 앱 정보(manifest), 알림 목록과 설정, 기기 알림. REDESIGN과 함께 켠다
  PWA: readFlag(import.meta.env.VITE_FEATURE_PWA, false),
} satisfies Record<string, boolean>;

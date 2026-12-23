/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />
/// <reference types="kakao.maps.d.ts" />

// 아래 세 인터페이스는 TS 전역 타입 보강용이라 이름을 바꿀 수 없어(ImportMetaEnv/ImportMeta/Window),
// I 접두사 네이밍 규칙만 파일 단위로 예외 처리한다.
/* eslint-disable @typescript-eslint/naming-convention */

// 앱에서 사용하는 환경변수 타입. (VITE_ 접두사만 클라이언트로 노출된다)
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  // GA4 측정 ID(G-XXXXXXXXXX). 없으면 analytics가 no-op으로 동작한다.
  readonly VITE_GA_ID?: string;
  // 카카오 지도 JavaScript 키. 카카오 콘솔의 JavaScript SDK 도메인에 등록된 도메인에서만 동작한다.
  readonly VITE_KAKAO_MAP_KEY?: string;
  // 새 홈의 캐릭터 그림 폴더 주소(motion, still 폴더). 다른 도메인이면 CORS를 허용해야 움직인다. 없으면 말풍선만 보인다.
  readonly VITE_HOME_CHARACTER_URL?: string;
  // 화면 제목 왼쪽 그림과 프로필 캐릭터(profile-school.webp 등)가 있는 주소. 없으면 제목과 기본 아바타만 보인다.
  readonly VITE_PAGE_ICON_URL?: string;
  // 화면에 보이는 캐릭터 이름. 없으면 '캐릭터'라고 적는다.
  readonly VITE_CHARACTER_NAME?: string;
  // 기능 플래그(constants/features.ts). 로컬·QA에서 미출시 서비스를 켤 때만 'true'로 둔다.
  readonly [key: `VITE_FEATURE_${string}`]: string | undefined;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// gtag.js가 전역(window)에 심는 값들. analytics.ts에서만 접근한다.
interface Window {
  [key: `ga-disable-${string}`]: boolean;
  dataLayer: unknown[];
  gtag: (...args: unknown[]) => void;
  // 로그인 콜백에서 index.html이 먼저 시작한 액세스 토큰 요청. refreshAccessToken.ts에서만 접근한다.
  __earlyAccessToken?: Promise<string>;
}

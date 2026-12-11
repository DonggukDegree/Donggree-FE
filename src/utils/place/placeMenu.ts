// [동글맵] 메뉴 표시용 순수 함수. 첫 HTML Worker(workers/seo-meta)도 쓰므로 브라우저·다른 유틸에 의존하지 않는다.
import type { TPlaceMenu } from '@/types/place/TPlace';

export const formatMenuPrice = (price: TPlaceMenu['price']) =>
  price === null ? '가격 변동' : `${price.toLocaleString('ko-KR')}원`;

// 상세 화면 메뉴 순서. 추천 메뉴를 앞으로 모으고, 추천끼리·나머지끼리는 입력 순서를 지킨다.
export const sortMenusForDisplay = (menus: readonly TPlaceMenu[]) => [
  ...menus.filter((menu) => menu.recommended),
  ...menus.filter((menu) => !menu.recommended),
];

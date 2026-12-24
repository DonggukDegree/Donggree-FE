import type { TGuideStep } from '@/types/guide';
import type {
  TPlaceCategory,
  TPlaceReportReason,
  TPlaceSubCategory,
  TPlaceTag,
  TReviewReportReason,
} from '@/types/place/TPlace';

// 동글맵 기준값. 캠퍼스 중심은 BE CampusArea.CENTER와 같은 좌표를 쓴다.
export const CAMPUS_CENTER = { lat: 37.55828693771417, lng: 127.00018391368702 } as const;

// 서비스 영역. BE CampusArea.RADIUS_METERS와 같은 값이며, 최종 판정은 서버가 다시 한다.
export const CAMPUS_RADIUS_METERS = 1_500;

// 등록 입력 제한. BE PlaceRegisterRequest 검증과 같은 값.
export const PLACE_FORM_LIMITS = {
  NAME_MAX: 30,
  BUSINESS_HOURS_MAX: 100,
  DESCRIPTION_MAX: 500,
  MENU_NAME_MAX: 30,
  MENU_MAX_COUNT: 50,
  MENU_PRICE_MAX: 1_000_000,
} as const;

// 카카오 지도 레벨은 숫자가 작을수록 확대(1이 최대 확대). 레벨 3 이하에서 이름 라벨, 4~6은 아이콘·클러스터, 6 초과 축소 금지.
export const MAP_MIN_LEVEL = 1;
export const MAP_INITIAL_LEVEL = 3;
export const MAP_LABEL_MAX_LEVEL = 3;
export const MAP_MAX_LEVEL = 6;

export const PLACE_MENU_PREVIEW_COUNT = 5;

// 칩·핀 공용 카테고리 정의. 순서가 곧 칩 노출 순서다. 색은 아이콘 핀 배경이라 이모지가 잘 보이는 색을 쓴다.
export const PLACE_CATEGORIES: readonly { value: TPlaceCategory; label: string; emoji: string; color: string }[] = [
  { value: 'RESTAURANT', label: '음식점', emoji: '🍚', color: '#ff7124' },
  { value: 'CAFE', label: '카페', emoji: '☕', color: '#a0522d' },
  { value: 'BAR', label: '술집', emoji: '🍺', color: '#d4a017' },
  { value: 'STUDY', label: '스터디', emoji: '📚', color: '#3b6fd8' },
  { value: 'LIFE', label: '생활', emoji: '🛍️', color: '#b9e3c6' },
  { value: 'ENTERTAINMENT', label: '오락', emoji: '🎮', color: '#d9c2f5' },
  { value: 'ETC', label: '기타', emoji: '📍', color: '#bfe0f5' },
] as const;

export const PLACE_CATEGORY_BY_VALUE = Object.fromEntries(
  PLACE_CATEGORIES.map((category) => [category.value, category]),
) as Record<TPlaceCategory, (typeof PLACE_CATEGORIES)[number]>;

// 카테고리별 상세카테고리. 순서가 곧 선택지 노출 순서이며 BE PlaceSubCategory의 상위 카테고리와 일치해야 한다.
export const PLACE_SUB_CATEGORIES_BY_CATEGORY: Record<TPlaceCategory, readonly TPlaceSubCategory[]> = {
  RESTAURANT: [
    'KOREAN',
    'CHINESE',
    'JAPANESE',
    'WESTERN',
    'SNACK',
    'ASIAN',
    'MEAT',
    'FAST_FOOD',
    'CAFETERIA',
    'RESTAURANT_ETC',
  ],
  CAFE: ['FRANCHISE', 'DESSERT', 'COFFEE', 'CAFE_ETC'],
  BAR: ['PUB', 'IZAKAYA', 'WINE_BAR', 'BAR_ETC'],
  STUDY: ['STUDY_CAFE', 'CAMPUS_FACILITY', 'LIBRARY', 'STUDY_ETC'],
  LIFE: ['CONVENIENCE_STORE', 'PRINT', 'STATIONERY', 'MEDICAL', 'BEAUTY', 'MART', 'FITNESS', 'LIFE_ETC'],
  ENTERTAINMENT: ['BILLIARDS', 'BOWLING', 'KARAOKE', 'PC_ROOM', 'ENTERTAINMENT_ETC'],
  ETC: ['SMOKING_AREA', 'WAYFINDING', 'OUTING', 'ETC'],
};

export const PLACE_SUB_CATEGORY_LABELS: Record<TPlaceSubCategory, string> = {
  KOREAN: '한식',
  CHINESE: '중식',
  JAPANESE: '일식',
  WESTERN: '양식',
  SNACK: '분식',
  ASIAN: '아시안',
  MEAT: '고기/구이',
  FAST_FOOD: '패스트푸드',
  CAFETERIA: '학식당',
  RESTAURANT_ETC: '기타',
  FRANCHISE: '프랜차이즈',
  DESSERT: '디저트/베이커리',
  COFFEE: '커피 전문',
  CAFE_ETC: '기타',
  PUB: '호프/요리주점',
  IZAKAYA: '이자카야',
  WINE_BAR: '바/와인',
  BAR_ETC: '기타',
  STUDY_CAFE: '스터디카페/독서실',
  CAMPUS_FACILITY: '학교 시설',
  LIBRARY: '도서관',
  STUDY_ETC: '기타',
  CONVENIENCE_STORE: '편의점',
  PRINT: '인쇄/복사',
  STATIONERY: '문구',
  MEDICAL: '병원/약국',
  BEAUTY: '미용',
  MART: '마트',
  FITNESS: '헬스/운동',
  LIFE_ETC: '기타',
  BILLIARDS: '당구장',
  BOWLING: '볼링장',
  KARAOKE: '노래방',
  PC_ROOM: 'PC방',
  ENTERTAINMENT_ETC: '기타',
  SMOKING_AREA: '흡연장',
  WAYFINDING: '길찾기',
  OUTING: '나들이',
  ETC: '기타',
};

// ✨ 숨은 맛집. 메인 카테고리와 별개인 태그로, 지도에서는 전용 칩을 눌렀을 때만 남색 ✨ 핀으로 보인다.
export const HIDDEN_GEM = { label: '숨은 맛집', emoji: '✨', color: '#1f2a5c' } as const;

// 숨은 맛집 태그. 순서가 곧 체크박스·칩 노출 순서이며 BE PlaceTag 순서와 같다.
export const PLACE_TAGS: readonly { value: TPlaceTag; label: string }[] = [
  { value: 'SHORTCUT', label: '지름길 맛집' },
  { value: 'STUDY', label: '공부 맛집' },
  { value: 'GATHERING', label: '회식 맛집' },
  { value: 'MEAL_DATE', label: '밥약 맛집' },
  { value: 'MOOD', label: '분위기 맛집' },
  { value: 'SOLO_DINING', label: '혼밥 맛집' },
  { value: 'COFFEE', label: '커피 맛집' },
  { value: 'GENUINE', label: '진짜 맛집' },
];

export const PLACE_TAG_LABELS = Object.fromEntries(PLACE_TAGS.map(({ value, label }) => [value, label])) as Record<
  TPlaceTag,
  string
>;

// 장소 신고 사유. 서버 enum 코드 순서대로 보여준다. 기타는 설명이 필수다.
export const PLACE_REPORT_REASONS: { value: TPlaceReportReason; label: string }[] = [
  { value: 'CLOSED', label: '폐업했어요' },
  { value: 'WRONG_LOCATION', label: '위치가 달라요' },
  { value: 'WRONG_NAME', label: '이름이 달라요' },
  { value: 'DUPLICATE', label: '중복된 장소예요' },
  { value: 'INAPPROPRIATE', label: '부적절한 내용이 있어요' },
  { value: 'OTHER', label: '기타' },
];

export const PLACE_REPORT_DESCRIPTION_MAX = 200;

// 장소 등록자·리뷰 작성자가 탈퇴했거나 조회되지 않을 때 닉네임 대신 쓰는 표기.
export const WITHDRAWN_MEMBER_LABEL = '탈퇴한 회원';
// 목록의 숨긴 리뷰 자리에 본문 대신 보여주는 문구(별점도 숨김).
export const HIDDEN_REVIEW_LABEL = '신고되어 숨겨진 리뷰입니다.';

// 리뷰 작성 제한. 서버도 같은 기준으로 다시 검증한다.
export const PLACE_REVIEW_LIMITS = { RATING_MIN: 1, RATING_MAX: 5, CONTENT_MIN: 10, CONTENT_MAX: 500 } as const;

// 리뷰 본문은 이 길이를 넘으면 3줄로 접고 펼치기 버튼을 둔다.
export const PLACE_REVIEW_FOLD_LENGTH = 90;

// 리뷰 신고 사유. 서버 enum 코드 순서대로 보여준다. 기타는 설명이 필수다.
export const REVIEW_REPORT_REASONS: { value: TReviewReportReason; label: string }[] = [
  { value: 'ABUSE', label: '욕설·비방이 있어요' },
  { value: 'SPAM', label: '광고·도배예요' },
  { value: 'FALSE_INFO', label: '사실과 다른 내용이에요' },
  { value: 'PRIVACY', label: '개인정보가 노출됐어요' },
  { value: 'OTHER', label: '기타' },
];

// 리뷰 목록은 처음 5개만 보이고, "리뷰 더보기"마다 10개씩 더 보인다(서버는 10개씩 커서 조회).
export const PLACE_REVIEW_INITIAL_COUNT = 5;
export const PLACE_REVIEW_MORE_COUNT = 10;

// 이 거리(m) 안의 장소는 최대로 확대해도 라벨 핀이 겹쳐 고를 수 없으므로 개수 핀 하나로 묶는다.
export const PLACE_OVERLAP_GROUP_METERS = 5;

// 동글맵 사용 설명(첫 방문 튜토리얼·? 다시 보기) 단계. illustration은 단계 위쪽 애니메이션 그림(mapGuideIllustration) 종류.
// 포인트 금액은 constants/point의 적립 기준과 같아야 한다.
export type TMapGuideIllustration = 'intro' | 'filter' | 'hiddenGem' | 'register' | 'review' | 'controls';
export const MAP_ONBOARDING_STEPS: (TGuideStep & { illustration: TMapGuideIllustration })[] = [
  {
    illustration: 'intro',
    title: '동국대생이 함께 만드는 지도',
    lead: '학교 주변 장소를 동국대생이 직접 모으고 검증해요.',
    items: [
      { emoji: '📍', text: '학교 반경 1.5km 안의 음식점·카페·술집·스터디 공간을 모았어요' },
      { emoji: '🙋', text: '동국대생이 직접 등록하고, 다녀와서 리뷰로 검증한 곳이에요' },
      { emoji: '⭐', text: '핀에 붙은 별점은 동국대생 리뷰의 평균이에요' },
    ],
  },
  {
    illustration: 'filter',
    title: '칩으로 원하는 장소만 골라요',
    items: [
      { emoji: '🍚', text: '위쪽 칩에서 음식점·카페·스터디 같은 카테고리를 골라요' },
      { emoji: '🔎', text: '카테고리를 고르면 한식·디저트처럼 세부 종류로 더 좁힐 수 있어요' },
      { emoji: '📋', text: '장소 목록에서는 별점 높은 순으로 볼 수 있어요. 휴대폰은 아래 목록을 위로 올려요' },
      { emoji: '👆', text: '핀을 누르면 영업시간·메뉴·리뷰를 한눈에 볼 수 있어요' },
    ],
  },
  {
    illustration: 'hiddenGem',
    title: '동글맵에만 있는 숨은 맛집',
    lead: '동국대생이 강력히 추천하는 곳에만 다는 태그예요.',
    items: [
      { emoji: '✨', text: '여러 장소 중 다른 학생들에게 특히 추천하고 싶은 테마가 있는 곳에 달아요' },
      { emoji: '🎓', text: '동국대생이라면 누구나 장소를 등록하거나 수정할 때 숨은 맛집으로 표시할 수 있어요' },
      {
        emoji: '🏷️',
        text: "'숨은 맛집' 칩을 누르면 혼밥·밥약·공부·지름길 같은 테마로 골라 볼 수 있어요",
      },
    ],
  },
  {
    illustration: 'register',
    title: '좋아하는 장소를 등록해요',
    items: [
      { emoji: '➕', text: '주황색 장소 등록(+) 버튼으로 새 장소를 등록해요' },
      { emoji: '🎁', text: '새 장소를 등록하면 500P를 받아요' },
      { emoji: '✨', text: '나만 알던 곳이라면 숨은 맛집으로 표시해 후배들과 나눠 주세요' },
    ],
  },
  {
    illustration: 'review',
    title: '리뷰와 정보 수정으로 함께 다듬어요',
    items: [
      { emoji: '⭐', text: '다녀온 곳에 별점과 리뷰를 남기면 100P, 아직 리뷰가 없던 곳이면 500P를 받아요' },
      { emoji: '✏️', text: "영업시간·메뉴가 달라졌다면 '장소 수정'으로 고쳐 주세요 (100P)" },
      { emoji: '🚨', text: '폐업했거나 정보가 틀린 장소는 신고해 주세요' },
    ],
  },
  {
    illustration: 'controls',
    title: '버튼으로 빠르게 이동해요',
    items: [
      { emoji: '📍', text: '내 위치 버튼으로 지금 있는 곳을 지도에 표시해요. 위치는 저장하지 않아요' },
      { emoji: '🏫', text: '학교 버튼을 누르면 언제든 학교 앞으로 돌아와요' },
      { emoji: '❓', text: '오른쪽 위 ? 버튼으로 이 설명을 다시 볼 수 있어요' },
    ],
  },
];

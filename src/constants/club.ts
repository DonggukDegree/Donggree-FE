/**
 * [동아리] 분류·상태·입력 제한 상수
 * 소속 분류와 활동 분야는 이 목록의 순서대로 표시한다.
 */
import type {
  TClubAffiliation,
  TClubField,
  TClubRecruitmentStatus,
  TClubRegistration,
  TClubRequesterRole,
  TClubRequestStatus,
  TClubRequestType,
  TClubSort,
} from '@/types/club/TClub';
import type { TAdminBannerStatus } from '@/types/club/TClubAdmin';
import type { TGuideStep } from '@/types/guide';

export const CLUB_AFFILIATIONS: { value: TClubAffiliation; label: string }[] = [
  { value: 'CENTRAL', label: '교내 중앙동아리' },
  { value: 'DEPARTMENT', label: '학과 소모임' },
  { value: 'UNION', label: '연합 동아리' },
  { value: 'CAMPUS_ORG', label: '교내 조직' },
];

export const CLUB_FIELDS: { value: TClubField; label: string }[] = [
  { value: 'PERFORMANCE', label: '공연' },
  { value: 'ACADEMIC', label: '학술/연구' },
  { value: 'VOLUNTEER', label: '봉사' },
  { value: 'SOCIAL_RELIGION', label: '사회/종교' },
  { value: 'CULTURE_HOBBY', label: '문화생활/취미' },
  { value: 'ART_CREATIVE', label: '예술/창작' },
  { value: 'SPORTS_LEISURE', label: '스포츠/레저' },
  { value: 'STARTUP_GROWTH', label: '창업/자기계발' },
  { value: 'SCIENCE_IT', label: '과학/공학/IT' },
  { value: 'BUSINESS_MARKETING', label: '경영/마케팅/금융' },
  { value: 'POLITICS_LAW', label: '정치/법률' },
  { value: 'MEDICAL_HEALTH', label: '의료/보건' },
  { value: 'BEAUTY', label: '뷰티/미용' },
  { value: 'COOKING_FOOD', label: '요리/식품' },
  { value: 'ENVIRONMENT_ENERGY', label: '환경/에너지' },
  { value: 'CONTENT_MEDIA', label: '콘텐츠/언론/미디어' },
  { value: 'EDUCATION', label: '교육' },
  { value: 'STUDENT_COUNCIL', label: '학생자치기구' },
  { value: 'STUDENT_GROUP_SUPPORTERS', label: '학생단체/서포터즈' },
];

export const CLUB_RECRUITMENT_STATUSES: { value: TClubRecruitmentStatus; label: string }[] = [
  { value: 'OPEN', label: '현재 모집 중' },
  { value: 'BEFORE', label: '모집 전' },
  { value: 'CLOSED', label: '모집 마감' },
];

export const CLUB_SORTS: { value: TClubSort; label: string }[] = [
  { value: 'DEADLINE', label: '마감 임박순' },
  { value: 'UPDATED', label: '최근 업데이트순' },
  { value: 'FAVORITES', label: '찜 많은 순' },
  { value: 'OLDEST', label: '오래된 순' },
];

export const CLUB_REQUEST_TYPE_LABELS: Record<TClubRequestType, string> = {
  REGISTER: '신규 등록',
  EDIT: '정보 수정',
  RECRUITMENT: '모집 등록',
};

export const CLUB_REQUEST_STATUS_LABELS: Record<TClubRequestStatus, string> = {
  PENDING: '검토 중',
  APPROVED: '승인',
  REJECTED: '반려',
  CANCELED: '취소',
};

export const CLUB_REQUESTER_ROLES: { value: TClubRequesterRole; label: string }[] = [
  { value: 'PRESIDENT', label: '회장/부회장' },
  { value: 'STAFF', label: '운영진' },
  { value: 'MEMBER', label: '일반 부원' },
  { value: 'OUTSIDER', label: '외부인' },
];

export const CLUB_REQUESTER_ROLE_LABELS = Object.fromEntries(
  CLUB_REQUESTER_ROLES.map(({ value, label }) => [value, label]),
) as Record<TClubRequesterRole, string>;

export const CLUB_AFFILIATION_LABELS = Object.fromEntries(
  CLUB_AFFILIATIONS.map(({ value, label }) => [value, label]),
) as Record<TClubAffiliation, string>;

export const CLUB_FIELD_LABELS = Object.fromEntries(CLUB_FIELDS.map(({ value, label }) => [value, label])) as Record<
  TClubField,
  string
>;

// 활동 분야 칩은 값마다 같은 색 계열의 테두리·글자색을 준다. Tailwind가 찾을 수 있게 클래스 문자열을 통째로 둔다.
const OUTLINE_COLORS = {
  gray: 'border-[#C9C9C6] text-[#4A4945]',
  brown: 'border-[#D6BBAE] text-[#6B4130]',
  orange: 'border-[#EDBE96] text-[#8A4A14]',
  yellow: 'border-[#E6CF95] text-[#735510]',
  green: 'border-[#A9D0AB] text-[#2C6B3A]',
  blue: 'border-[#9DC1DA] text-[#1F5A85]',
  purple: 'border-[#C9B3DA] text-[#5B3A7A]',
  pink: 'border-[#E8B4CB] text-[#8C2F5D]',
  red: 'border-[#EFB1AA] text-[#9B2C22]',
} as const;

export const CLUB_FIELD_CHIP_COLORS: Record<TClubField, string> = {
  PERFORMANCE: OUTLINE_COLORS.pink,
  ACADEMIC: OUTLINE_COLORS.blue,
  VOLUNTEER: OUTLINE_COLORS.green,
  SOCIAL_RELIGION: OUTLINE_COLORS.brown,
  CULTURE_HOBBY: OUTLINE_COLORS.yellow,
  ART_CREATIVE: OUTLINE_COLORS.purple,
  SPORTS_LEISURE: OUTLINE_COLORS.orange,
  STARTUP_GROWTH: OUTLINE_COLORS.red,
  SCIENCE_IT: OUTLINE_COLORS.gray,
  BUSINESS_MARKETING: OUTLINE_COLORS.yellow,
  POLITICS_LAW: OUTLINE_COLORS.brown,
  MEDICAL_HEALTH: OUTLINE_COLORS.red,
  BEAUTY: OUTLINE_COLORS.pink,
  COOKING_FOOD: OUTLINE_COLORS.orange,
  ENVIRONMENT_ENERGY: OUTLINE_COLORS.green,
  CONTENT_MEDIA: OUTLINE_COLORS.purple,
  EDUCATION: OUTLINE_COLORS.blue,
  STUDENT_COUNCIL: OUTLINE_COLORS.gray,
  STUDENT_GROUP_SUPPORTERS: OUTLINE_COLORS.orange,
};

// 목록을 한 번에 받는 개수(PC 4열 기준 3줄). 목록 끝에 가까워지면 다음 12개를 자동으로 이어 받는다.
export const CLUB_LIST_PAGE_SIZE = 12;

export const CLUB_LIMITS = {
  NAME_MAX: 30,
  DESCRIPTION_MIN: 10,
  DESCRIPTION_MAX: 1000,
  FIELDS_MAX: 3,
  ROOM_MAX: 50,
  OFFICERS_MAX: 5,
  OFFICER_TEXT_MAX: 20,
  IMAGES_MAX: 3,
  // 서버가 받는 한 장 상한. 고른 사진은 크롭·축소해 올리므로 원본은 더 커도 된다.
  IMAGE_BYTES_MAX: 5 * 1024 * 1024,
  IMAGE_SOURCE_BYTES_MAX: 20 * 1024 * 1024,
  // 목록 카드·상세 화면과 같은 가로 4:3으로 자르고, 긴 변 최대 1440px로 줄여 올린다.
  IMAGE_ASPECT: 4 / 3,
  IMAGE_OUTPUT_WIDTH_MAX: 1440,
  // 브라우저에서 바로 미리보기 되는 형식만 받는다(HEIC 등은 제외).
  IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  NOTICE_MAX: 1000,
  LINKS_MAX: 3,
  LINK_LABEL_MAX: 10,
  CONTACT_MAX: 100,
} as const;

export const CLUB_POINTS = {
  FIRST_REGISTRATION: 500,
  RECRUITMENT: 100,
  GENERATION_UPDATE: 100,
} as const;

// ── 관리자 ──
export const CLUB_REGISTRATION_LABELS: Record<TClubRegistration, string> = {
  PROVISIONAL: '임시 등록',
  OFFICIAL: '정식 등록',
};

export const CLUB_BANNER_LIMITS = {
  EYEBROW_MAX: 12,
  TITLE_MAX: 40,
  DESCRIPTION_MAX: 60,
};

// 글자 배너 배경. 목록의 기본 배너와 같은 결의 그라데이션 몇 가지.
export const CLUB_BANNER_BACKGROUNDS: { value: string; label: string }[] = [
  { value: 'linear-gradient(120deg, #ff6a3d 0%, #ff952b 55%, #ffc46b 100%)', label: '주황' },
  { value: 'linear-gradient(120deg, #3a3fd9 0%, #5b6cff 55%, #8fa2ff 100%)', label: '파랑' },
  { value: 'linear-gradient(120deg, #0f9b6c 0%, #2ebf8a 55%, #8be0b8 100%)', label: '초록' },
  { value: 'linear-gradient(120deg, #6a3fd9 0%, #8f6bff 55%, #c3b0ff 100%)', label: '보라' },
  { value: 'linear-gradient(120deg, #1f2430 0%, #3a4150 55%, #697077 100%)', label: '검정' },
];

export const CLUB_BANNER_STATUS_LABELS: Record<TAdminBannerStatus, string> = {
  LIVE: '노출 중',
  SCHEDULED: '노출 예정',
  ENDED: '노출 종료',
  OFF: '꺼짐',
};

// ── 사용 설명 ──
// 동아리 쇼핑 사용 설명 모달 단계. illustration은 단계 위쪽 애니메이션 그림(clubGuideIllustration) 종류.
export type TClubGuideIllustration = 'filter' | 'verify' | 'kinds' | 'active' | 'register' | 'update';
export const CLUB_GUIDE_STEPS: (TGuideStep & { illustration: TClubGuideIllustration })[] = [
  {
    illustration: 'filter',
    title: '믿고 지원하는 동아리 쇼핑',
    lead: '누구나 안심하고 지원할 수 있도록 만들었어요.',
    items: [
      { emoji: '❌', text: '불순한 목적을 가진 동아리' },
      { emoji: '❌', text: '실체 없는 허위 동아리' },
      { emoji: '✅', text: '동국대생이 검증한 안전한 동아리만 모았어요' },
    ],
  },
  {
    illustration: 'verify',
    title: '이렇게 검증해요',
    items: [
      { emoji: '🎓', text: '인증된 동국대생만 등록을 요청할 수 있어요' },
      { emoji: '🔍', text: '관리자가 안전한 동아리인지 직접 찾아봐요' },
      { emoji: '📞', text: '필요하면 요청자 연락처로 활동 내용을 한 번 더 확인해요' },
      { emoji: '✅', text: '검증을 통과해 승인된 동아리만 올라가요' },
    ],
  },
  {
    illustration: 'kinds',
    title: '동국대생을 모집한다면 어디든',
    lead: '교내 중앙동아리만이 아니에요.',
    items: [
      { emoji: '📚', text: '학과 소모임' },
      { emoji: '🤝', text: '여러 학교가 함께하는 연합 동아리' },
      { emoji: '🗳️', text: '총학생회, 동아리 연합회 같은 학생자치기구까지 등록할 수 있어요' },
    ],
  },
  {
    illustration: 'active',
    title: '지금도 활동 중인지 확인해요',
    items: [
      { emoji: '📅', text: '등록할 때 동아리 활동 기간을 함께 받아요' },
      { emoji: '🔄', text: '최소 6개월마다 정보를 업데이트받아요' },
      { emoji: '🟢', text: "그래서 '현재 활동 중'인 동아리인지 바로 알 수 있어요" },
    ],
  },
  {
    illustration: 'register',
    title: '우리 동아리도 올려 보세요',
    items: [
      { emoji: '✍️', text: "'신규 동아리 등록'으로 등록을 요청하면 돼요" },
      { emoji: '📝', text: '자세히 소개할수록 신뢰도가 높아져 더 빨리 승인돼요' },
      { emoji: '🙌', text: '동아리를 찾는 학생들도 믿고 지원할 수 있어요' },
    ],
  },
  {
    illustration: 'update',
    title: '정보 수정과 모집 등록',
    items: [
      { emoji: '✏️', text: '등록된 동아리 정보가 부족하면 동아리 상세의 연필 버튼으로 고칠 수 있어요' },
      { emoji: '➕', text: '신규 부원을 모집할 때는 + 버튼으로 모집을 등록해 모집 중임을 알려요' },
    ],
  },
];

/** [올해의 어워즈] 순서는 포스터의 왼쪽 위부터 행 기준 */
export const DEFAULT_AWARDS = ['음식', '소비', '만남', '노래', '사건', '감정'];
export const AWARD_GROUPS = [
  { label: '일상', items: [...DEFAULT_AWARDS, '여행', '장소', '사람'] },
  { label: '문화', items: ['영화', '드라마', '책', '공연', '콘텐츠', '글귀', '전시', '앨범', '웹툰', '구독'] },
  { label: '팬', items: ['최애', '차애', '도파민', '밈', '사진', '입덕', '과소비', '굿즈', '직캠'] },
  { label: '감정', items: ['도전', '성장', '추억', '사랑', '후회', '행복', '감동', '성공', '실패'] },
  {
    label: '학교',
    items: ['동아리', '프로젝트', '학점', '성적', '강의', '수업', '과제', '팀플', '축제', '학식', '대외활동', '인턴'],
  },
  { label: '직장', items: ['부서', '회식', '동료', '성과', '출근룩', '점심', '휴가', '꿀템', '워크숍', '야근'] },
];

export const POSTER = { width: 1080, height: 1920, photoWidth: 480, photoHeight: 360 };
export const photoPosition = (index: number) => ({ x: 44 + (index % 2) * 512, y: 484 + Math.floor(index / 2) * 462 });

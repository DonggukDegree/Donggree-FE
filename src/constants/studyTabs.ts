/** [학업] 모바일 학업 화면 탭. 순서대로 옆에 놓인 화면처럼 밀려 전환된다. */
import { FEATURES } from '@/constants/features';

export const STUDY_TABS = [
  { name: '리포트', path: '/graduation', target: 'graduation' },
  ...(FEATURES.ROADMAP ? ([{ name: '로드맵', path: '/roadmap', target: 'roadmap' }] as const) : []),
  ...(FEATURES.REDESIGN
    ? ([{ name: '학업 정보', path: '/my-page/academic-records', target: 'academic_records' }] as const)
    : []),
] as const;

/** 탭을 보여줄 학업 화면인지 */
export const isStudyPage = (pathname: string) =>
  FEATURES.BOTTOM_BAR && STUDY_TABS.length > 1 && STUDY_TABS.some(({ path }) => path === pathname);

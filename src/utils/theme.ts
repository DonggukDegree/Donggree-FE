/**
 * [공용 > 화면 모드] 시스템 설정, 라이트, 다크 중 고른 값을 브라우저에 기억하고 html 속성으로 적용한다.
 * 관리자 화면과 정각원의 비밀은 밝은 배경에 맞춘 화면이라 항상 라이트로 보여준다.
 */
import { FEATURES } from '@/constants/features';

export const THEME_MODES = ['system', 'light', 'dark'] as const;
export type TThemeMode = (typeof THEME_MODES)[number];

const STORAGE_KEY = 'donggree.theme';
const LIGHT_ONLY_ROOTS = ['/admin', '/mystery'];

const isUnder = (pathname: string, root: string) => pathname === root || pathname.startsWith(`${root}/`);

export const readThemeMode = (): TThemeMode => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return THEME_MODES.find((mode) => mode === saved) ?? 'system';
  } catch {
    return 'system';
  }
};

export const saveThemeMode = (mode: TThemeMode) => {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // 저장이 막힌 브라우저에서는 이번 방문에만 적용한다.
  }
};

export const resolveTheme = (mode: TThemeMode, isSystemDark: boolean, pathname: string): 'light' | 'dark' => {
  if (LIGHT_ONLY_ROOTS.some((root) => isUnder(pathname, root))) return 'light';
  if (mode === 'system') return isSystemDark ? 'dark' : 'light';
  return mode;
};

export const applyTheme = (theme: 'light' | 'dark', pathname: string) => {
  const { dataset } = document.documentElement;
  if (!FEATURES.REDESIGN || isUnder(pathname, '/admin')) {
    delete dataset.redesign;
    delete dataset.theme;
    return;
  }
  dataset.redesign = '';
  dataset.theme = theme;
};

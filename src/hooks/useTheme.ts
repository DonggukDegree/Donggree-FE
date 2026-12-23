/** [공용 > 화면 모드] 고른 모드와 기기 설정, 현재 주소에 맞춰 html 속성을 바꾼다. 레이아웃에서 한 번만 쓴다. */
import { useLayoutEffect } from 'react';

import { FEATURES } from '@/constants/features';
import { useThemeStore } from '@/stores/themeStore';
import { applyTheme, resolveTheme } from '@/utils/theme';

export default function useTheme(pathname: string) {
  const mode = useThemeStore((state) => state.mode);
  const setTheme = useThemeStore((state) => state.setTheme);

  useLayoutEffect(() => {
    if (!FEATURES.REDESIGN) return;
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => {
      const theme = resolveTheme(mode, systemDark.matches, pathname);
      applyTheme(theme, pathname);
      setTheme(theme);
    };
    update();
    systemDark.addEventListener('change', update);
    return () => systemDark.removeEventListener('change', update);
  }, [mode, pathname, setTheme]);
}

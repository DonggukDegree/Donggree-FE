/** [전역 상태] 화면 모드. 고른 값과, 지금 화면에 적용된 라이트/다크를 함께 둔다. */
import { create } from 'zustand';

import { readThemeMode, saveThemeMode, type TThemeMode } from '@/utils/theme';

interface IThemeState {
  mode: TThemeMode;
  theme: 'light' | 'dark';
  setMode: (mode: TThemeMode) => void;
  setTheme: (theme: 'light' | 'dark') => void;
}

export const useThemeStore = create<IThemeState>((set) => ({
  mode: readThemeMode(),
  theme: 'light',
  setMode: (mode) => {
    saveThemeMode(mode);
    set({ mode });
  },
  setTheme: (theme) => set({ theme }),
}));

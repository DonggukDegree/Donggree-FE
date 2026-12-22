/** [공용] 토스트. 화면 모드(라이트, 다크)에 맞춰 색을 바꾼다. */
import { Toaster } from 'sonner';

import { useThemeStore } from '@/stores/themeStore';

export default function AppToaster() {
  const theme = useThemeStore((state) => state.theme);
  return <Toaster position="top-center" richColors theme={theme} />;
}

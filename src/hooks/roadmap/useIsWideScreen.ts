/** [수강 로드맵·동글맵] PC 레이아웃(lg, 1024px 이상) 여부. 로드맵의 끌어서 담기와 학기 선택 창, 동글맵의 왼쪽 패널은 PC에서만 쓴다. */
import { useSyncExternalStore } from 'react';

const QUERY = '(min-width: 1024px)';

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

export default function useIsWideScreen() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

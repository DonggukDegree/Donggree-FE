/**
 * [공용] 화면 오른쪽 아래 떠 있는 버튼 묶음
 * 맨 위로 가기 등 원형 버튼을 위에서 아래로 쌓는다. 모바일 바텀바가 있으면 그 위로 올린다.
 */
import type { ReactNode } from 'react';

import { FEATURES } from '@/constants/features';

export default function FloatingActionStack({ children }: { children: ReactNode }) {
  return (
    <div
      className={`fixed right-4 z-40 flex flex-col items-center gap-3 lg:right-6 lg:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] ${
        FEATURES.BOTTOM_BAR
          ? 'bottom-[calc(6.25rem+env(safe-area-inset-bottom))]'
          : 'bottom-[calc(1rem+env(safe-area-inset-bottom))]'
      }`}
    >
      {children}
    </div>
  );
}

/**
 * [공용] 화면 오른쪽 아래 떠 있는 버튼 묶음
 * 맨 위로 가기 등 원형 버튼을 위에서 아래로 쌓는다. 관리자 화면 전환 버튼(AdminModeToggle)은 왼쪽 아래라 겹치지 않는다.
 */
import type { ReactNode } from 'react';

export default function FloatingActionStack({ children }: { children: ReactNode }) {
  return (
    <div className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-center gap-3 lg:right-6 lg:bottom-[calc(1.5rem+env(safe-area-inset-bottom))]">
      {children}
    </div>
  );
}

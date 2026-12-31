/** [올해의 어워즈] 고정 문구는 원본 서체로 미리 그린 한 장에서 꺼낸다. 새 문구는 일반 텍스트로 표시한다. */
import type { CSSProperties } from 'react';

import lettering from '@/assets/awards/lettering.json';

const positions: Record<string, number[]> = lettering;

export default function AwardLabel({ children, bold = false }: { children: string; bold?: boolean }) {
  const position = positions[children + (bold ? 'Bold' : '')];
  if (!position) return children;
  const [x = 0, y = 0, width = 0] = position;
  // 원본 48px 기준 좌표를 em으로 환산해 화면 크기와 글자 확대를 따른다.
  const style = {
    '--label-x': -x / 48 + 'em',
    '--label-y': -y / 48 + 'em',
    '--label-width': width / 48 + 'em',
  } as CSSProperties;
  return (
    <span className="award-label" style={style}>
      {children}
    </span>
  );
}

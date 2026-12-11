/** [공용] 사용 설명 첫 방문 기록과 애니메이션 순서 변수 */
import { describe, expect, it } from 'vitest';

import { createGuideSeenFlag, guideTiming } from '@/utils/guide';

describe('사용 설명 도우미', () => {
  it('본 것으로 기록하기 전에는 보지 않았고, 기록하면 같은 페이지 안에서 다시 띄우지 않음', () => {
    const flag = createGuideSeenFlag('donggree.test.guideSeen');
    expect(flag.hasSeen()).toBe(false);
    flag.markSeen();
    expect(flag.hasSeen()).toBe(true);
  });

  it('지연과 길이를 ms 단위 CSS 변수로 만들고, 길이가 없으면 지연만 넣음', () => {
    expect(guideTiming(300, 1200)).toEqual({ '--delay': '300ms', '--duration': '1200ms' });
    expect(guideTiming(500)).toEqual({ '--delay': '500ms' });
  });
});

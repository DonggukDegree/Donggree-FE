/**
 * [공용] 사용 설명 모달 도우미 (동아리 쇼핑·동글맵)
 * - guideTiming: 그림 요소가 순서대로 움직이도록 CSS 변수(--delay·--duration)를 만든다. 규칙은 guideModal.css.
 * - createGuideSeenFlag: 첫 방문에 자동으로 띄운 설명을 봤는지 브라우저 단위 불리언으로만 기억한다(개인정보 없음).
 */
import type { CSSProperties } from 'react';

export const guideTiming = (delayMs: number, durationMs?: number) =>
  ({
    '--delay': `${delayMs}ms`,
    ...(durationMs === undefined ? {} : { '--duration': `${durationMs}ms` }),
  }) as CSSProperties;

export const createGuideSeenFlag = (storageKey: string) => {
  // 저장소 차단 시에도 같은 페이지 안에서 반복 노출되지 않도록 메모리 값을 함께 유지한다.
  let seenInMemory = false;
  return {
    hasSeen: (): boolean => {
      if (seenInMemory) return true;
      try {
        return localStorage.getItem(storageKey) === '1';
      } catch {
        return false;
      }
    },
    markSeen: () => {
      seenInMemory = true;
      try {
        localStorage.setItem(storageKey, '1');
      } catch {
        // 저장소를 사용할 수 없으면 메모리 값만으로 이번 페이지의 반복 노출을 막는다.
      }
    },
  };
};

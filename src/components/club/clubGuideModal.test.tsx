/** [동아리] 동아리 쇼핑 사용 설명 모달의 첫 단계 구성·단계 목록 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import ClubGuideModal from '@/components/club/clubGuideModal';
import { CLUB_GUIDE_STEPS } from '@/constants/club';

describe('ClubGuideModal', () => {
  it('첫 단계는 닫기·그림·제목·목록·진행 점 6개와 다음 버튼만 보여주고 이전 버튼은 없다', () => {
    const html = renderToStaticMarkup(<ClubGuideModal />);

    expect(html).toContain('aria-label="사용 설명 닫기"');
    expect(html).toContain('검증된 동아리');
    expect(html).toContain('믿고 지원하는 동아리 쇼핑');
    expect(html).toContain('동국대생이 검증한 안전한 동아리만 모았어요');
    expect(html).toContain('aria-label="6단계 중 1단계"');
    expect(html).toContain('>다음</button>');
    expect(html).not.toContain('이전');
    expect(html).not.toContain('확인</button>');
  });

  it('목적·검증·등록 가능 단체·활동 확인·등록 방법·정보 수정과 모집 등록 순서로 안내한다', () => {
    expect(CLUB_GUIDE_STEPS.map((step) => step.illustration)).toEqual([
      'filter',
      'verify',
      'kinds',
      'active',
      'register',
      'update',
    ]);
    // 진행 점 key로 쓰므로 제목이 겹치면 안 된다.
    expect(new Set(CLUB_GUIDE_STEPS.map((step) => step.title)).size).toBe(CLUB_GUIDE_STEPS.length);
  });
});

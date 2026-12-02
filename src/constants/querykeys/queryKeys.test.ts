/** [관리자 > 신고 관리] 처리·숨김·되돌리기·정지 후 함께 무효화되도록 상세 키가 신고 관리 뿌리 아래에 있는지 검사 */
import { describe, expect, it } from 'vitest';

import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';

const startsWithRoot = (key: readonly unknown[]) =>
  QUERY_KEYS.ADMIN_REPORTS_ROOT.every((part, index) => key[index] === part);

describe('신고 관리 쿼리 키', () => {
  it('장소 상세·회원 포인트 키는 ADMIN_REPORTS_ROOT 무효화에 포함됨', () => {
    expect(startsWithRoot(QUERY_KEYS.GET_ADMIN_PLACE(10))).toBe(true);
    expect(startsWithRoot(QUERY_KEYS.GET_ADMIN_MEMBER_POINTS(7))).toBe(true);
  });

  it('회원 포인트 키는 회원 상세·목록 키와 겹치지 않음', () => {
    expect(QUERY_KEYS.GET_ADMIN_MEMBER_POINTS(7)).not.toEqual(QUERY_KEYS.GET_ADMIN_MEMBER(7));
    expect(QUERY_KEYS.GET_ADMIN_PLACE(10)).not.toEqual(QUERY_KEYS.GET_ADMIN_REPORT('places', 10));
  });
});

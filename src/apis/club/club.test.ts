/** [동아리] 전체 목록의 정렬과 페이지 경계는 서버에서 계산한다. */
import { describe, expect, it, vi } from 'vitest';

import axiosInstance from '@/apis/axiosInstance';
import { getClubs } from '@/apis/club/club';
import { CLUB_SORTS } from '@/constants/club';
import { EMPTY_CLUB_FILTERS } from '@/utils/club/club';

vi.mock('@/apis/axiosInstance', () => ({ default: { get: vi.fn() } }));

describe('동아리 목록 정렬', () => {
  it('마감 임박순부터 네 가지 정렬만 제공한다', () => {
    expect(CLUB_SORTS.map(({ value }) => value)).toEqual(['DEADLINE', 'UPDATED', 'FAVORITES', 'OLDEST']);
  });

  it.each(CLUB_SORTS)('$label 요청에 활동 분야와 커서를 함께 전달한다', async ({ value }) => {
    const page = { clubs: [], nextCursor: null, totalCount: 0 };
    vi.mocked(axiosInstance.get).mockResolvedValueOnce({ data: { result: page } });
    const result = await getClubs(
      { sort: value, filters: { ...EMPTY_CLUB_FILTERS, fields: ['STUDENT_GROUP_SUPPORTERS'] }, favoriteIds: null },
      'cursor',
    );
    expect(axiosInstance.get).toHaveBeenLastCalledWith(
      '/api/clubs',
      expect.objectContaining({
        params: expect.objectContaining({ sort: value, fields: ['STUDENT_GROUP_SUPPORTERS'], cursor: 'cursor' }),
      }),
    );
    expect(result).toEqual(page);
  });
});

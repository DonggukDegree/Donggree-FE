import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import MyPage from '@/pages/myPage/index';

const state = vi.hoisted(() => ({
  summary: { data: { totalPoints: 12500 } } as { data?: { totalPoints: number } },
  access: null as 'full' | 'staff' | null,
}));

vi.mock('@/hooks/point/usePointSummary', () => ({ default: () => state.summary }));
vi.mock('@/hooks/auth/useLogout', () => ({ default: () => ({ mutate: vi.fn(), isPending: false }) }));
vi.mock('@/hooks/auth/useAdminAccess', () => ({ default: () => ({ access: state.access, isChecking: false }) }));
vi.mock('@/hooks/useInView', () => ({ default: () => [vi.fn(), true] }));

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <MyPage />
    </MemoryRouter>,
  );

describe('마이페이지', () => {
  it('내 포인트 카드가 총 포인트를 보여주고 적립 내역으로 이동', () => {
    expect(render()).toMatch(/<a [^>]*href="\/my-page\/points"[^>]*>.*내 포인트.*12,500P/);
  });

  it('포인트를 아직 못 받았으면 숫자 대신 -', () => {
    state.summary = {};
    expect(render()).toMatch(/내 포인트.*>-</);
  });

  it.each(['full', 'staff'] as const)(
    '관리자 화면을 쓸 수 있는 회원(%s)은 로그아웃 뒤에 관리자 화면 전환 버튼',
    (access) => {
      state.access = access;
      expect(render()).toMatch(/로그아웃<\/button><button[^>]*>관리자 화면 전환<\/button>/);
    },
  );

  it('일반 회원과 승인 전 교직원은 로그아웃만 보임', () => {
    state.access = null;
    const html = render();
    expect(html).toContain('로그아웃');
    expect(html).not.toContain('관리자 화면');
  });
});

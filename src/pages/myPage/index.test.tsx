import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Children, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { STAFF_PENDING_MESSAGE } from '@/constants/memberType';
import MyPage from '@/pages/myPage/index';

const state = vi.hoisted(() => ({
  summary: { data: { totalPoints: 12500 } } as { data?: { totalPoints: number } },
  access: null as 'full' | 'staff' | null,
  isStaffPending: false,
  navigate: vi.fn(),
  toastInfo: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: { info: state.toastInfo } }));
vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useNavigate: () => state.navigate,
}));

vi.mock('@/hooks/point/usePointSummary', () => ({ default: () => state.summary }));
vi.mock('@/hooks/auth/useLogout', () => ({ default: () => ({ mutate: vi.fn(), isPending: false }) }));
vi.mock('@/hooks/auth/useAdminAccess', () => ({
  default: () => ({ access: state.access, isStaffPending: state.isStaffPending, isChecking: false }),
}));
vi.mock('@/hooks/useInView', () => ({ default: () => [vi.fn(), true] }));

const render = () =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <MyPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

// 화면을 띄우지 않고 마이페이지가 돌려준 요소에서 관리자 화면 전환 버튼의 클릭 처리만 꺼내 실행한다.
type TClickable = { onClick?: () => void; children?: ReactNode };
const findByText = (node: ReactNode, text: string): TClickable | undefined => {
  for (const child of Children.toArray(node)) {
    if (!isValidElement<TClickable>(child)) continue;
    if (child.props.children === text) return child.props;
    const found = findByText(child.props.children, text);
    if (found) return found;
  }
  return undefined;
};
const clickAdminButton = () => findByText(MyPage(), '관리자 화면 전환')?.onClick?.();

beforeEach(() => {
  vi.clearAllMocks();
  state.access = null;
  state.isStaffPending = false;
});

describe('마이페이지', () => {
  it('만다라트 보관함으로 이동하는 카드를 표시', () => {
    expect(render()).toContain('href="/my-page/mandalart"');
  });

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
      clickAdminButton();
      expect(state.navigate).toHaveBeenCalledWith('/admin');
      expect(state.toastInfo).not.toHaveBeenCalled();
    },
  );

  it('승인 대기 교직원은 버튼을 눌러도 이동하지 않고 승인 대기 안내만 뜸', () => {
    state.isStaffPending = true;
    expect(render()).toMatch(/로그아웃<\/button><button[^>]*>관리자 화면 전환<\/button>/);
    clickAdminButton();
    expect(state.toastInfo).toHaveBeenCalledWith(STAFF_PENDING_MESSAGE);
    expect(state.navigate).not.toHaveBeenCalled();
  });

  it('학생과 외부인은 로그아웃만 보임', () => {
    const html = render();
    expect(html).toContain('로그아웃');
    expect(html).not.toContain('관리자 화면');
  });
});

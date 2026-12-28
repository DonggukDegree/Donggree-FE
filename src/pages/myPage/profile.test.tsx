/** [프로필 관리] 회원 유형별 라디오 잠금·학번 칸·인증 상태 표시 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import Profile from '@/pages/myPage/profile';
import type { TUserInfo } from '@/types/user/TGetUserInfo';

const state = vi.hoisted(() => ({ user: null as unknown, socialLogin: false }));

vi.mock('@/constants/features', () => ({
  FEATURES: {
    get SOCIAL_LOGIN() {
      return state.socialLogin;
    },
    REDESIGN: false,
  },
}));
vi.mock('@/components/myPage/socialAccounts', () => ({ default: () => <section>간편 로그인 관리</section> }));
vi.mock('@/hooks/user/useUserInfo', () => ({
  default: () => ({ data: state.user, isPending: false, isError: false }),
}));
vi.mock('@/hooks/user/useUpdateProfile', () => ({ default: () => ({ mutate: vi.fn(), isPending: false }) }));
vi.mock('@/hooks/user/useDeleteAccount', () => ({ default: () => ({ mutate: vi.fn() }) }));
vi.mock('@/components/myPage/profileVerification', () => ({ default: () => <p>학생 인증 상태</p> }));

const user = (overrides: Partial<TUserInfo>): TUserInfo => ({
  studentId: null,
  name: '김동국',
  nickname: '동그리',
  identityVerified: false,
  schoolEmailVerified: false,
  memberType: 'EXTERNAL',
  staffApproved: false,
  onboarded: true,
  ...overrides,
});

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <Profile />
    </MemoryRouter>,
  );

const radio = (html: string, value: string) => new RegExp(`<input[^>]*value="${value}"[^>]*>`).exec(html)?.[0] ?? '';
const studentIdInput = (html: string) => /<input[^>]*inputMode="numeric"[^>]*>/.exec(html)?.[0] ?? '';

describe('프로필 회원 유형', () => {
  beforeEach(() => {
    state.user = user({});
    state.socialLogin = false;
  });

  it('소셜 로그인을 켜면 닉네임 입력칸과 수정 버튼 사이에 간편 로그인 관리를 표시한다', () => {
    expect(render()).not.toContain('간편 로그인 관리');
    state.socialLogin = true;
    expect(render()).toMatch(/닉네임을 입력해주세요.*간편 로그인 관리.*수정하기/);
  });

  it('외부인은 유형을 고를 수 있고 학번 칸은 비활성, 학생 인증 상태는 숨김', () => {
    const html = render();
    expect(radio(html, 'EXTERNAL')).toContain('checked=""');
    expect(radio(html, 'STUDENT')).not.toContain('disabled=""');
    expect(radio(html, 'STAFF')).not.toContain('disabled=""');
    expect(studentIdInput(html)).toContain('disabled=""');
    expect(html).toContain('외부인 회원');
    expect(html).not.toContain('학생 인증 상태');
  });

  it('학생은 학생으로 잠기고 학번을 입력하며 학생 인증 상태를 보여줌', () => {
    state.user = user({ memberType: 'STUDENT', studentId: '2026000001' });
    const html = render();
    expect(radio(html, 'STUDENT')).toContain('checked=""');
    expect(radio(html, 'STUDENT')).toContain('disabled=""');
    expect(radio(html, 'EXTERNAL')).toContain('disabled=""');
    expect(studentIdInput(html)).not.toContain('disabled=""');
    expect(html).toContain('학생 인증 상태');
  });

  it('SUPER_ADMIN은 학생으로 표시하고 잠금', () => {
    state.user = user({ memberType: 'SUPER_ADMIN', studentId: '2026000001' });
    const html = render();
    expect(radio(html, 'STUDENT')).toMatch(/checked=""[^>]*disabled=""|disabled=""[^>]*checked=""/);
  });

  it('교직원은 교직원으로 잠기고 승인 대기·승인 완료 상태를 보여줌', () => {
    state.user = user({ memberType: 'STAFF' });
    let html = render();
    expect(radio(html, 'STAFF')).toContain('checked=""');
    expect(radio(html, 'STAFF')).toContain('disabled=""');
    expect(studentIdInput(html)).toContain('disabled=""');
    expect(html).toContain('교직원 승인 대기');
    state.user = user({ memberType: 'STAFF', staffApproved: true });
    html = render();
    expect(html).toContain('교직원 인증 완료');
  });
});

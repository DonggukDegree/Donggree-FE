/** [온보딩] 회원 유형 라디오 위치·기본 미선택·학번 비활성 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import OnBoardingModal from '@/components/onboarding/onBoardingModal';
import SignupMatchModal from '@/components/onboarding/signupMatchModal';

vi.mock('@/hooks/auth/useOnboarding', () => ({ default: () => ({ mutate: vi.fn(), isPending: false }) }));
// 서버 렌더링은 zustand 초기 스냅샷을 읽으므로 열린 온보딩 모달 상태를 직접 준다.
vi.mock('@/stores/modalStore', () => ({
  useModalStore: (selector?: (state: unknown) => unknown) => {
    const state = { type: 'onboarding', closeModal: vi.fn(), openSocialLink: vi.fn() };
    return selector ? selector(state) : state;
  },
}));

describe('온보딩 모달', () => {
  it('동일 정보 안내는 문장을 구분하고 기존 계정 연결과 별도 가입을 선택할 수 있다', () => {
    const html = renderToStaticMarkup(<SignupMatchModal onCreate={vi.fn()} />);
    expect(html).toMatch(
      /동일한 정보로 이미 가입한 계정이 있어요\.<\/span><span[^>]*>기존 계정을 연결하면 이전 학업 기록을 그대로 이용할 수 있어요\./,
    );
    expect(html).toMatch(/기존 계정 연결하기.*새 계정으로 가입하기/);
    expect(html).not.toMatch(/카카오|Google|네이버/);
  });

  it('가입 대기에는 연결 모달을 여는 링크만 추가하고 로그인 선택지는 숨긴다', () => {
    const html = renderToStaticMarkup(
      <OnBoardingModal
        pending={{
          version: 'pending',
          target: 'GOOGLE',
          verifyWith: null,
          signup: true,
          management: false,
          removal: false,
        }}
      />,
    );
    expect(html).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*>이미 회원이신가요\?<\/button>/);
    expect(html).not.toMatch(/인증을 마쳤어요|취소하고 돌아가기|기존 계정 연결하기|기존 계정 확인/);
    expect(renderToStaticMarkup(<OnBoardingModal />)).not.toContain('이미 회원이신가요?');
  });

  it('이름 아래·학번 위에 학생·교직원·외부인 라디오를 두고 기본 선택 없음', () => {
    const html = renderToStaticMarkup(<OnBoardingModal />);
    const name = html.indexOf('>이름<');
    const radio = html.indexOf('>회원 유형<');
    const studentId = html.indexOf('>학번<');
    expect(name).toBeLessThan(radio);
    expect(radio).toBeLessThan(studentId);
    expect(html.match(/type="radio"/g)).toHaveLength(3);
    expect(html).not.toContain('checked=""');
    expect(html.indexOf('동국대 학생')).toBeLessThan(html.indexOf('>교직원<'));
    expect(html.indexOf('>교직원<')).toBeLessThan(html.indexOf('>외부인<'));
  });

  it('유형을 고르기 전에는 학번 칸과 시작하기가 비활성', () => {
    const html = renderToStaticMarkup(<OnBoardingModal />);
    expect(html).toMatch(/<input[^>]*placeholder="회원 유형을 먼저 선택해주세요"[^>]*disabled=""/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>동그리 시작하기<\/button>/);
  });
});

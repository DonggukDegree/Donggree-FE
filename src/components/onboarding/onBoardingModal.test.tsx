/** [온보딩] 회원 유형 라디오 위치·기본 미선택·학번 비활성 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import OnBoardingModal from '@/components/onboarding/onBoardingModal';

vi.mock('@/hooks/auth/useOnboarding', () => ({ default: () => ({ mutate: vi.fn(), isPending: false }) }));
// 서버 렌더링은 zustand 초기 스냅샷을 읽으므로 열린 온보딩 모달 상태를 직접 준다.
vi.mock('@/stores/modalStore', () => ({ useModalStore: () => ({ type: 'onboarding', closeModal: vi.fn() }) }));

describe('온보딩 모달', () => {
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

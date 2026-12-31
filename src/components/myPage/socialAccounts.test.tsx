/** [마이페이지] 제공자별 연동 상태와 마지막 로그인 수단 보호 */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

import SocialAccounts from '@/components/myPage/socialAccounts';
import SocialUnlinkModal from '@/components/myPage/socialUnlinkModal';

const accounts = vi.hoisted(() => ({ data: ['KAKAO'] }));
vi.mock('@/stores/modalStore', () => ({ useModalStore: () => vi.fn() }));
vi.mock('@/constants/features', () => ({ FEATURES: { SOCIAL_LOGIN: true, GOOGLE_LOGIN: true, NAVER_LOGIN: true } }));
vi.mock('@/hooks/customQuery', () => ({ useCoreQuery: () => accounts, useCoreMutation: () => ({ isPending: false }) }));
vi.mock('@/apis/auth/social', () => ({ fetchSocialAccounts: vi.fn(), startSocialChange: vi.fn() }));
vi.mock('@/utils/analytics/analytics', () => ({ trackEvent: vi.fn() }));

it('한 수단만 연동되어 있으면 해당 수단만 해제할 수 없다', () => {
  accounts.data = ['KAKAO'];
  const html = renderToStaticMarkup(<SocialAccounts />);
  expect(html).toMatch(/aria-label="카카오 연동 해제"[^>]*disabled/);
  expect(html.match(/disabled=""/g)).toHaveLength(1);
  expect(html).toContain('aria-label="Google 연동하기"');
  expect(html).toContain('aria-label="네이버 연동하기"');
});
it('둘 이상 연동되면 연동한 수단을 모두 해제 대상으로 선택할 수 있다', () => {
  accounts.data = ['GOOGLE', 'NAVER'];
  const html = renderToStaticMarkup(<SocialAccounts />);
  expect(html).not.toContain('disabled=""');
  expect(html).toContain('aria-label="카카오 연동하기"');
  expect(html).toContain('aria-label="Google 연동 해제"');
  expect(html).toContain('aria-label="네이버 연동 해제"');
});

it('해제 모달에서 남겨 둘 수단만 인증할 수 있고 즉시 해제를 안내한다', () => {
  accounts.data = ['KAKAO', 'GOOGLE', 'NAVER'];
  const html = renderToStaticMarkup(<SocialUnlinkModal target="KAKAO" hasUnsavedChanges />);
  expect(html).toContain('카카오 연동을 해제할까요?');
  expect(html).toContain('바로 연동이 해제돼요');
  expect(html).toContain('프로필을 먼저 저장해 주세요');
  expect(html).toContain('Google로 인증하기');
  expect(html).toContain('네이버로 인증하기');
  expect(html).not.toContain('카카오로 인증하기');
  expect(html).toContain('취소');
});
it.each([['KAKAO'], ['GOOGLE']])('해제 대상이나 남길 수단이 사라지면 인증을 시작하지 않는다 (%s)', (only) => {
  accounts.data = [only];
  const html = renderToStaticMarkup(<SocialUnlinkModal target="KAKAO" hasUnsavedChanges={false} />);
  expect(html).not.toContain('인증하기');
  expect(html).toContain('연동 상태를 다시 확인');
});

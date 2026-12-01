/** [동글맵] 학생 인증 안내 모달의 두 인증 경로 배치와 교직원·외부인 안내 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import StudentVerificationModal from '@/components/map/studentVerificationModal';
import type { TUserInfo } from '@/types/user/TGetUserInfo';

const state = vi.hoisted(() => ({ user: undefined as Partial<TUserInfo> | undefined }));
vi.mock('@/hooks/user/useUserInfo', () => ({ default: () => ({ data: state.user }) }));

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <StudentVerificationModal />
    </MemoryRouter>,
  );

describe('학생 인증 안내 모달', () => {
  beforeEach(() => {
    state.user = { memberType: 'STUDENT', staffApproved: false };
  });

  it('두 인증 버튼을 한 줄에 대등하게 두고 닫기는 그 아래에 표시', () => {
    const html = render();
    expect(html).toContain('학생 인증이 필요해요');
    const row = /<div class="flex w-full gap-2">(.*?)<\/div>/.exec(html)?.[1] ?? '';
    expect(row).toContain('학교 이메일 인증하기');
    expect(row).toContain('성적표로 인증하기');
    expect(row.match(/flex-1/g)).toHaveLength(2);
    expect(html.indexOf('성적표로 인증하기')).toBeLessThan(html.indexOf('>닫기<'));
  });

  it('승인 전 교직원에게는 인증 경로 대신 관리자 승인 안내만 표시', () => {
    state.user = { memberType: 'STAFF', staffApproved: false };
    const html = render();
    expect(html).toContain('교직원 승인을 기다리고 있어요');
    expect(html).not.toContain('학교 이메일 인증하기');
    expect(html).not.toContain('성적표로 인증하기');
  });

  it('외부인에게는 쓰기 가능한 회원 범위 안내만 표시', () => {
    state.user = { memberType: 'EXTERNAL', staffApproved: false };
    const html = render();
    expect(html).toContain('인증된 동국대 학생과 승인된 교직원만');
    expect(html).not.toContain('성적표로 인증하기');
  });
});

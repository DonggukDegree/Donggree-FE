/** [관리자 > 신고 관리 > 회원] 회원 상세의 프로필·숫자 카드·포인트 내역·정지 이력·동작 버튼 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import MemberPanel from '@/components/admin/report/memberPanel';
import type { TAdminMember } from '@/types/admin/TAdminReport';

const member: TAdminMember = {
  memberId: 7,
  nickname: '아코',
  name: '김아코',
  studentId: '2026000001',
  collegeName: 'AI융합대학',
  departmentName: '컴퓨터공학전공',
  suspendedUntil: '2999-12-13T10:00:00',
};

const state = vi.hoisted(() => ({
  memberType: 'STUDENT',
  staffApproved: false,
  staffDepartment: null as string | null,
  // 회원 상세 확장 필드. legacy=true면 이전 서버 응답처럼 빠진다.
  legacy: false,
  pointsError: false,
  approve: vi.fn(),
  confirm: vi.fn(),
}));

vi.mock('@/hooks/admin/useAdminConfirm', () => ({ default: () => state.confirm }));
vi.mock('@/hooks/admin/queries/useAdminReports', () => ({
  useAdminMember: () => ({
    data: {
      member,
      role: state.memberType,
      memberType: state.memberType,
      staffApproved: state.staffApproved,
      staffDepartment: state.staffDepartment,
      joinedAt: '2026-03-02T09:00:00',
      receivedReviewReportCount: 4,
      placeReportSuspensionCount: 1,
      receivedReportCount: 5,
      ...(state.legacy ? {} : { registeredPlaceCount: 2, reviewCount: 12, schoolEmailVerified: true }),
      suspensions: [
        {
          id: 3,
          days: 30,
          source: 'REPORT',
          reportType: 'REVIEW',
          reportId: 2,
          note: '욕설',
          startsAt: '2026-11-13T10:00:00',
          endsAt: '2999-12-13T10:00:00',
          createdBy: 1,
          liftedAt: null,
          liftedBy: null,
        },
      ],
    },
    isPending: false,
    isError: false,
  }),
  useAdminMemberPoints: () =>
    state.pointsError
      ? { data: undefined, isPending: false, isError: true }
      : {
          data: {
            totalPoints: 1100,
            recentHistories: [
              {
                historyId: 2,
                reason: 'PLACE_REGISTER',
                amount: 500,
                revoked: true,
                createdAt: '2026-11-20T12:00:00',
              },
              {
                historyId: 1,
                reason: 'PLACE_REVIEW',
                amount: 100,
                revoked: false,
                createdAt: '2026-11-10T12:00:00',
              },
            ],
          },
          isPending: false,
          isError: false,
        },
}));
vi.mock('@/hooks/admin/mutations/useAdminReportActions', () => ({
  useAdminMemberSuspension: () => ({ isPending: false, mutate: vi.fn() }),
  useAdminLiftSuspension: () => ({ isPending: false, mutate: vi.fn() }),
  useAdminStaffApproval: () => ({ isPending: false, mutate: state.approve }),
}));

describe('신고 관리 회원 탭', () => {
  beforeEach(() => {
    state.memberType = 'STUDENT';
    state.staffApproved = false;
    state.legacy = false;
    state.pointsError = false;
  });

  it('고른 회원이 없으면 아래 목록에서 고르라고 안내', () => {
    const html = renderToStaticMarkup(<MemberPanel selectedId={null} />);
    expect(html).toContain('아래 회원 목록에서 회원을 골라주세요.');
  });

  it('프로필에 닉네임·이름·학번·소속·가입일·학교 이메일 인증을 보여줌', () => {
    const html = renderToStaticMarkup(<MemberPanel selectedId={7} />);
    expect(html).toMatch(/<h2[^>]*>아코<\/h2>/);
    expect(html).toContain('김아코');
    expect(html).toContain('2026000001');
    expect(html).toContain('AI융합대학 컴퓨터공학전공');
    expect(html).toContain('2026.03.02 09:00');
    expect(html).toMatch(/학교 이메일<\/dt><dd[^>]*>인증 완료/);
    expect(html).toMatch(/정지 ~2999\.12\.13 10:00/);
  });

  it('숫자 카드에 포인트·등록 장소·리뷰·받은 신고·리뷰 신고·장소 신고 정지', () => {
    const html = renderToStaticMarkup(<MemberPanel selectedId={7} />);
    expect(html).toMatch(/포인트<\/dt><dd[^>]*>1,100P/);
    expect(html).toMatch(/등록 장소<\/dt><dd[^>]*>2개/);
    expect(html).toMatch(/리뷰<\/dt><dd[^>]*>12개/);
    expect(html).toMatch(/받은 신고<\/dt><dd[^>]*>5건/);
    expect(html).toMatch(/리뷰 신고<\/dt><dd[^>]*>4건/);
    expect(html).toMatch(/장소 신고 정지<\/dt><dd[^>]*>1회/);
  });

  it('이전 서버 응답에 없는 등록 장소·리뷰·학교 이메일과 포인트 조회 실패는 "-"로 표시', () => {
    state.legacy = true;
    state.pointsError = true;
    const html = renderToStaticMarkup(<MemberPanel selectedId={7} />);
    expect(html).toMatch(/등록 장소<\/dt><dd[^>]*>-</);
    expect(html).toMatch(/리뷰<\/dt><dd[^>]*>-</);
    expect(html).toMatch(/학교 이메일<\/dt><dd[^>]*>-</);
    expect(html).toMatch(/포인트<\/dt><dd[^>]*>-</);
    expect(html).toContain('포인트 내역을 불러오지 못했어요.');
  });

  it('최근 포인트 내역은 내 포인트와 같은 항목 이름, 회수된 적립은 회수 표시', () => {
    const html = renderToStaticMarkup(<MemberPanel selectedId={7} />);
    expect(html).toContain('최근 포인트 내역');
    expect(html).toContain('동글맵 새 장소 등록');
    expect(html).toContain('2026.11.20 12:00 · 숨김 처리로 회수됨');
    expect(html).toMatch(/line-through[^"]*">\+500P/);
    expect(html).toContain('동글맵 리뷰 작성');
    expect(html).toContain('+100P');
  });

  it('정지 이력과 정지 중이면 다시 정지·해제, 버튼은 내용 폭(가로로 늘어나지 않음)', () => {
    const html = renderToStaticMarkup(<MemberPanel selectedId={7} />);
    expect(html).toContain('정지 이력 1건');
    expect(html).toContain('30일 · 신고 처리 (리뷰 신고 #2)');
    expect(html).toContain('욕설');
    expect(html).toContain('다시 정지');
    expect(html).not.toMatch(/disabled=""[^>]*>정지 해제/);
    expect(html).not.toMatch(/<button[^>]*flex-1[^>]*>/);
  });

  it('학생·승인된 교직원은 회원 유형 배지만 보이고 승인 버튼이 없음', () => {
    let html = renderToStaticMarkup(<MemberPanel selectedId={7} />);
    expect(html).toMatch(/bg-primary-30 text-primary-90">학생<\/span>/);
    expect(html).not.toContain('교직원 승인');
    state.memberType = 'STAFF';
    state.staffApproved = true;
    html = renderToStaticMarkup(<MemberPanel selectedId={7} />);
    expect(html).toMatch(/bg-primary-30 text-primary-90">교직원<\/span>/);
    expect(html).not.toContain('교직원 승인');
  });

  it('담당 학과는 교직원에게만 보이고 적지 않았으면 -로 표시', () => {
    expect(renderToStaticMarkup(<MemberPanel selectedId={7} />)).not.toContain('담당 학과');
    state.memberType = 'STAFF';
    expect(renderToStaticMarkup(<MemberPanel selectedId={7} />)).toMatch(/담당 학과<\/dt><dd[^>]*>-<\/dd>/);
    state.staffDepartment = '법학과';
    expect(renderToStaticMarkup(<MemberPanel selectedId={7} />)).toMatch(/담당 학과<\/dt><dd[^>]*>법학과<\/dd>/);
    state.staffDepartment = null;
  });

  it('승인 대기 교직원은 승인 대기 배지와 교직원 승인 버튼을 보여줌', () => {
    state.memberType = 'STAFF';
    const html = renderToStaticMarkup(<MemberPanel selectedId={7} />);
    expect(html).toMatch(/text-alert">교직원 승인 대기<\/span>/);
    expect(html).toMatch(/<button[^>]*>교직원 승인<\/button>/);
  });
});

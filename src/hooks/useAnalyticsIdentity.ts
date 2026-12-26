/** [공통 > 분석] 인증·학과 속성을 모든 화면에서 동기화 */
import type { QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { getUserReports } from '@/apis/report/report';
import { getUserInfo } from '@/apis/user/user';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreQuery } from '@/hooks/customQuery';
import { hasSessionHint, useAuthStore } from '@/stores/authStore';
import { markOperatorDevice, resetAnalyticsIdentity, syncAnalyticsIdentity } from '@/utils/analytics/analytics';
import { getMemberIdFromAccessToken, getRoleFromAccessToken, isAdminRole } from '@/utils/auth/authRole';
import { analyticsMemberType, isStudentMember } from '@/utils/user/memberType';

// React effect보다 먼저 차단해 로그아웃·계정 전환 직후의 자동 전송도 막는다.
export const observeAnalyticsIdentity = (queryClient: QueryClient) =>
  useAuthStore.subscribe((state, previous) => {
    const oldMember = getMemberIdFromAccessToken(previous.accessToken);
    const newMember = getMemberIdFromAccessToken(state.accessToken);
    if (
      oldMember === newMember &&
      getRoleFromAccessToken(previous.accessToken) === getRoleFromAccessToken(state.accessToken)
    )
      return;
    resetAnalyticsIdentity(oldMember !== null);
    if (oldMember !== null && oldMember !== newMember) {
      void queryClient.cancelQueries({ queryKey: QUERY_KEYS.GET_USER_INFO });
      void queryClient.cancelQueries({ queryKey: QUERY_KEYS.REPORTS_ROOT });
      queryClient.removeQueries({ queryKey: QUERY_KEYS.GET_USER_INFO });
      queryClient.removeQueries({ queryKey: QUERY_KEYS.REPORTS_ROOT });
      void queryClient.cancelQueries({ queryKey: QUERY_KEYS.MYSTERY_ROOT });
      queryClient.removeQueries({ queryKey: QUERY_KEYS.MYSTERY_ROOT });
      void queryClient.cancelQueries({ queryKey: QUERY_KEYS.MANDALART_ROOT });
      queryClient.removeQueries({ queryKey: QUERY_KEYS.MANDALART_ROOT });
    }
  });

export default function useAnalyticsIdentity() {
  const token = useAuthStore((state) => state.accessToken);
  const memberId = getMemberIdFromAccessToken(token);
  const role = getRoleFromAccessToken(token);
  const admin = isAdminRole(role);
  const sessionExpected = Boolean(token) || hasSessionHint();
  const user = useCoreQuery(QUERY_KEYS.GET_USER_INFO, ({ signal }) => getUserInfo({ signal, passiveAuth: true }), {
    enabled: sessionExpected && !admin,
    retry: false,
  });
  // 성적표는 온보딩을 마친 동국대 학생만 있다. 회원 유형은 토큰이 아니라 내 정보 기준으로 보고,
  // 관리자(SUPER_ADMIN)는 학생이어도 분석 대상에서 빠지므로 조회하지 않는다.
  const reportsEnabled = Boolean(
    token && !admin && user.isSuccess && user.data?.onboarded && isStudentMember(user.data),
  );
  const reports = useCoreQuery(QUERY_KEYS.GET_USER_REPORTS, ({ signal }) => getUserReports(signal, true), {
    enabled: reportsEnabled,
    retry: false,
  });

  useEffect(() => {
    if (admin) {
      // 이 기기는 이후 로그아웃·일반 계정이어도 운영자 기기로 보고 통계에서 뺀다.
      markOperatorDevice();
      syncAnalyticsIdentity('excluded', null);
      return;
    }
    if (!sessionExpected) {
      syncAnalyticsIdentity('allowed', null, { member_type: 'guest' });
      return;
    }
    // 권한·사용자 확인 실패를 익명 사용자로 추측하지 않는다.
    if (!token || role === null || !user.isSuccess || (reportsEnabled && reports.isPending)) {
      syncAnalyticsIdentity('pending', null);
      return;
    }
    const meta = reportsEnabled && reports.isSuccess ? reports.data?.meta : undefined;
    syncAnalyticsIdentity('allowed', memberId, {
      // 학생은 학교 이메일·PDF 본인인증 여부로, 교직원은 관리자 승인 여부로 나누고 외부인은 따로 본다.
      member_type: user.data ? analyticsMemberType(user.data) : 'member',
      department: meta?.department ?? null,
      college_name: meta?.collegeName ?? null,
      admission_year: meta?.admissionYear ? String(meta.admissionYear) : null,
    });
  }, [
    admin,
    sessionExpected,
    token,
    role,
    memberId,
    user.isSuccess,
    reportsEnabled,
    reports.isPending,
    reports.isSuccess,
    reports.data,
    user.data,
  ]);
}

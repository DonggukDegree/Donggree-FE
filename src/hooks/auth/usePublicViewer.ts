/**
 * [공용] 공개 화면(동글맵·동아리 쇼핑)을 보는 사람이 회원인지 비회원인지 확인
 * 두 화면은 비로그인에게도 공개라, 로그인 이력이 없으면 사용자 정보를 요청하지 않고 바로 비회원으로 본다.
 * 로그인 이력이 있으면 분석 동기화와 같은 passiveAuth 조회를 써서 토큰 재발급이 실패해도 로그인 화면으로 보내지 않는다.
 * 4xx(미인증 등)는 비회원, 응답 없음·5xx는 회원 여부를 모르는 상태로 둔다(라우트 게이트가 오류 화면 처리).
 */
import { getUserInfo } from '@/apis/user/user';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreQuery } from '@/hooks/customQuery';
import { hasSessionHint, useAuthStore } from '@/stores/authStore';
import { getErrorStatus } from '@/utils/error';

export default function usePublicViewer() {
  const token = useAuthStore((state) => state.accessToken);
  const sessionExpected = Boolean(token) || hasSessionHint();
  const query = useCoreQuery(QUERY_KEYS.GET_USER_INFO, ({ signal }) => getUserInfo({ signal, passiveAuth: true }), {
    enabled: sessionExpected,
    retry: false,
  });
  const status = query.isError ? getErrorStatus(query.error) : undefined;
  const isGuest = !sessionExpected || (status !== undefined && status >= 400 && status < 500);
  return {
    user: isGuest ? undefined : query.data,
    isGuest,
    isChecking: sessionExpected && query.isPending,
    isError: query.isError,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
}

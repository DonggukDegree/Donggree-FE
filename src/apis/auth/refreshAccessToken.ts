/** [공통 > 인증] 쿠키로 액세스 토큰을 받고 같은 시점의 갱신 요청을 합친다. */
import axios from 'axios';

import type { TCommonResponse } from '@/types/common';

let pendingRefresh: Promise<string> | null = null;

const postRefresh = () =>
  axios
    // 공통 인터셉터를 거치면 이 요청의 401이 다시 갱신을 시작한다.
    .post<TCommonResponse<{ accessToken: string }>>(
      `${import.meta.env.VITE_API_URL}/auth/refresh`,
      {},
      { withCredentials: true },
    )
    .then(({ data }) => data.result.accessToken);

// 로그인 직후 index.html이 먼저 시작한 요청이 있으면 한 번만 가져다 쓴다. 토큰이 전역에 남지 않도록 꺼내면서 지운다.
const takeEarlyRequest = () => {
  if (typeof window === 'undefined') return undefined;
  const early = window.__earlyAccessToken;
  delete window.__earlyAccessToken;
  return early;
};

export const requestAccessToken = () => {
  // 먼저 시작한 요청이 실패하면 다시 요청해, 정지·만료 안내에 필요한 오류 응답을 기존과 같게 받는다.
  pendingRefresh ??= (takeEarlyRequest()?.catch(postRefresh) ?? postRefresh()).finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
};

/** [공통 > 인증] 쿠키로 액세스 토큰을 받고 같은 시점의 갱신 요청을 합친다. */
import axios from 'axios';

import type { TCommonResponse } from '@/types/common';

let pendingRefresh: Promise<string> | null = null;

export const requestAccessToken = () => {
  pendingRefresh ??= axios
    // 공통 인터셉터를 거치면 이 요청의 401이 다시 갱신을 시작한다.
    .post<TCommonResponse<{ accessToken: string }>>(
      `${import.meta.env.VITE_API_URL}/auth/refresh`,
      {},
      { withCredentials: true },
    )
    .then(({ data }) => data.result.accessToken)
    .finally(() => {
      pendingRefresh = null;
    });
  return pendingRefresh;
};

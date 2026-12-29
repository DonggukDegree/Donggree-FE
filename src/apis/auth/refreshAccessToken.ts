/** [공통 > 인증] 쿠키로 액세스 토큰을 받고 같은 시점의 갱신 요청을 합친다. */
import axios, { AxiosError, AxiosHeaders } from 'axios';

import { useAuthStore } from '@/stores/authStore';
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

// 첫 내 정보 조회와 동시에 발생한 401도 같은 갱신을 기다린다.
export const hasEarlySession = () => typeof window !== 'undefined' && !!window.__earlySession;

// 내 정보를 읽기 전에 로그아웃하거나 계정이 바뀌면 이전 문서의 응답을 재사용하지 않는다.
if (hasEarlySession()) {
  const unsubscribe = useAuthStore.subscribe(() => {
    delete window.__earlySession;
    unsubscribe();
  });
}

const readSession = async (early: Promise<Response>) => {
  const response = await early;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // 기존 만료/정지 처리에 HTTP 상태와 응답 본문을 그대로 전달한다.
    const config = { headers: new AxiosHeaders() };
    throw new AxiosError('Session refresh failed', undefined, undefined, undefined, {
      status: response.status,
      statusText: response.statusText,
      headers: {},
      config,
      data,
    });
  }
  const token = data?.result?.accessToken;
  if (typeof token !== 'string' || !token) throw new Error('Missing access token');
  return token;
};

const startRefresh = () => {
  if (typeof window !== 'undefined' && window.__earlySession) {
    const early = window.__earlySession;
    delete window.__earlySession;
    return readSession(early);
  }
  return takeEarlyRequest()?.catch(postRefresh) ?? postRefresh();
};

export const requestAccessToken = () => {
  pendingRefresh ??= startRefresh().finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
};

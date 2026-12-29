/**
 * [공용] axios 인스턴스
 * 모든 API 호출이 지나가는 단일 통로.
 *  - withCredentials: refreshToken(HttpOnly 쿠키)을 자동으로 실어 보낸다
 *  - 요청 인터셉터: 메모리에 있는 accessToken을 Authorization 헤더에 붙인다
 *  - 응답 인터셉터: 401이면 refresh를 '한 번만' 수행하고, 나머지 요청은 그 결과를 기다렸다가 재시도한다
 *  - 정지 회원(403 AUTH403_2)은 요청·토큰 재발급 모두 막히므로 로그인 상태를 지우고 정지 안내 토스트 후 홈으로 보낸다
 */
import axios, { CanceledError } from 'axios';
import { toast } from 'sonner';

import { hasEarlySession, requestAccessToken } from '@/apis/auth/refreshAccessToken';
import { hasSessionHint, useAuthStore } from '@/stores/authStore';
import {
  formatSuspensionMessage,
  getSuspensionFromError,
  SUSPENSION_TOAST_ID,
  type TSuspension,
} from '@/utils/auth/suspension';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

// 첫 내 정보 조회만 복구를 기다린다. 공개 API와 화면 표시를 막지 않는다.
let restoring: Promise<void> | null = null;
const restoreSession = async (passiveAuth = false) => {
  const initial = useAuthStore.getState();
  try {
    const token = await requestAccessToken();
    if (useAuthStore.getState().accessToken === token) return;
    if (useAuthStore.getState() !== initial || !hasSessionHint()) throw new CanceledError();
    initial.setAccessToken(token);
  } catch (error) {
    if (useAuthStore.getState() !== initial) throw new CanceledError();
    // 정지 안내는 응답 인터셉터에서 한 번만 처리한다.
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (!passiveAuth || status === 400 || status === 401) initial.clearAuth();
    throw error;
  }
};

axiosInstance.interceptors.request.use(async (config) => {
  if (config.method === 'get' && config.url === '/api/users/me' && !useAuthStore.getState().accessToken) {
    if (hasEarlySession() && hasSessionHint()) {
      restoring = restoreSession(config.passiveAuth).finally(() => {
        restoring = null;
      });
    }
    if (restoring) {
      await restoring;
      // 이미 갱신한 토큰으로 보낸 첫 요청의 401은 다시 갱신하지 않는다.
      config._retry = true;
    }
  }
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 같은 화면의 여러 요청이 한꺼번에 막혀도 토스트는 하나만 띄운다(같은 id는 sonner가 합친다).
const handleSuspension = (suspension: TSuspension) => {
  useAuthStore.getState().clearAuth();
  toast(formatSuspensionMessage(suspension), { id: SUSPENSION_TOAST_ID, duration: 10_000 });
  if (window.location.pathname !== '/') window.location.href = '/';
};

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    const suspension = getSuspensionFromError(error.response?.data);
    if (suspension) {
      handleSuspension(suspension);
      return Promise.reject(error);
    }

    if (!originalRequest || error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    // 한 번도 로그인한 적 없는(세션 힌트 없는) 사용자는 refreshToken 쿠키도 없으므로,
    // refresh를 시도해봐야 400(쿠키 없음)으로 실패할 뿐이다. 불필요한 왕복을 막기 위해 바로 거절한다.
    // (미인증 상태에서 보호 경로 진입 시 발생하던 refresh 호출 1회를 제거)
    if (!hasSessionHint()) {
      return Promise.reject(error);
    }

    // 같은 요청이 다시 401을 받으면 두 번째 갱신을 시도하지 않는다.
    originalRequest._retry = true;

    const initial = useAuthStore.getState();
    return requestAccessToken().then(
      (token) => {
        const auth = useAuthStore.getState();
        if (auth !== initial && auth.accessToken !== token) throw new CanceledError();
        if (auth.accessToken !== token) auth.setAccessToken(token);
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return axiosInstance(originalRequest);
      },
      (refreshError) => {
        if (useAuthStore.getState() !== initial) return Promise.reject(error);
        const refreshSuspension = axios.isAxiosError(refreshError)
          ? getSuspensionFromError(refreshError.response?.data)
          : null;
        if (refreshSuspension) {
          handleSuspension(refreshSuspension);
          return Promise.reject(error);
        }
        // 로그인 화면 이동은 라우트 가드에 맡기고, 여기서는 인증 상태만 정리한다.
        // 응답 없는 실패를 로그아웃으로 간주하면 관리자 세션을 익명으로 오인할 수 있다.
        const status = axios.isAxiosError(refreshError) ? refreshError.response?.status : undefined;
        if (!originalRequest.passiveAuth || status === 400 || status === 401) useAuthStore.getState().clearAuth();
        return Promise.reject(error);
      },
    );
  },
);

export default axiosInstance;

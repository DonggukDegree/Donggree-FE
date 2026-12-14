import type { InternalAxiosRequestConfig } from 'axios';
import axios, { AxiosError, AxiosHeaders } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';

import axiosInstance from '@/apis/axiosInstance';
import { hasSessionHint, useAuthStore } from '@/stores/authStore';

const adapter = axiosInstance.defaults.adapter;
const httpError = (status: number, config: InternalAxiosRequestConfig = { headers: new AxiosHeaders() }) =>
  new AxiosError('HTTP error', undefined, config, undefined, {
    status,
    statusText: '',
    data: null,
    headers: {},
    config,
  });

describe('공개 화면에서 세션 만료', () => {
  afterEach(() => {
    useAuthStore.getState().clearAuth();
    axiosInstance.defaults.adapter = adapter;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([400, 401])('갱신 응답이 %i이면 현재 주소에서 로그아웃 상태로 전환한다', async (status) => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    const path = '/slitherlink?size=7';
    const location = { href: path };
    vi.stubGlobal('window', { location });
    useAuthStore.getState().setAccessToken('expired');
    if (status === 400) useAuthStore.setState({ accessToken: null }); // 새로 들어와 세션 힌트만 남은 상태
    axiosInstance.defaults.adapter = async (config) => {
      throw httpError(401, config);
    };
    const refresh = vi.spyOn(axios, 'post').mockRejectedValue(httpError(status));

    await expect(axiosInstance.get('/api/users/me')).rejects.toMatchObject({ response: { status: 401 } });

    expect(location.href).toBe(path);
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(hasSessionHint()).toBe(false);
    expect(refresh).toHaveBeenCalledOnce();
  });
});

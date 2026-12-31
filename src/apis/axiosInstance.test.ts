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

describe('재방문 시 HTML에서 시작한 세션 복구', () => {
  const deferredResponse = () => {
    let resolve!: (response: Response) => void;
    const promise = new Promise<Response>((done) => {
      resolve = done;
    });
    return { promise, resolve };
  };
  const setup = (response: Promise<Response>) => {
    const storage = new Map([['hasSession', '1']]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    vi.stubGlobal('window', { __earlySession: response, location: { pathname: '/' } });
    const post = vi.spyOn(axios, 'post').mockRejectedValue(new Error('중복 갱신'));
    const send = vi.fn(async (config: InternalAxiosRequestConfig) => ({
      config,
      status: 200,
      statusText: '',
      headers: {},
      data: config.headers.Authorization,
    }));
    axiosInstance.defaults.adapter = send;
    return { post, send };
  };

  afterEach(() => {
    useAuthStore.getState().clearAuth();
    axiosInstance.defaults.adapter = adapter;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('공개 API는 기다리지 않고 내 정보 조회들은 첫 요청부터 같은 토큰을 사용한다', async () => {
    const early = deferredResponse();
    const { post, send } = setup(early.promise);
    const first = axiosInstance.get('/api/users/me');
    const second = axiosInstance.get('/api/users/me');
    await axiosInstance.get('/public');
    expect(send).toHaveBeenCalledOnce();
    expect(window).not.toHaveProperty('__earlySession');
    early.resolve(Response.json({ result: { accessToken: 'restored' } }));
    expect((await first).data).toBe('Bearer restored');
    expect((await second).data).toBe('Bearer restored');
    expect(post).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledTimes(3);
  });

  it.each([400, 401, 503])('갱신 실패(%i)는 중복 요청 없이 전달하고 일시 장애 시에는 이력을 남긴다', async (status) => {
    const { post, send } = setup(Promise.resolve(new Response(null, { status })));
    await expect(axiosInstance.get('/api/users/me', { passiveAuth: true })).rejects.toMatchObject({
      response: { status },
    });
    expect(hasSessionHint()).toBe(status === 503);
    expect(post).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('복구한 토큰이 거절되면 갱신을 반복하지 않는다', async () => {
    const { post, send } = setup(Promise.resolve(Response.json({ result: { accessToken: 'restored' } })));
    send.mockImplementationOnce(async (config) => {
      throw httpError(401, config);
    });
    await expect(axiosInstance.get('/api/users/me')).rejects.toMatchObject({ response: { status: 401 } });
    expect(send).toHaveBeenCalledOnce();
    expect(post).not.toHaveBeenCalled();
  });

  it.each([null, 'next'])('복구가 끝나기 전에 로그아웃하거나 계정을 바꾸면 이전 응답을 버린다 (%s)', async (next) => {
    const early = deferredResponse();
    const { send } = setup(early.promise);
    const request = axiosInstance.get('/api/users/me');
    await vi.waitFor(() => expect(window).not.toHaveProperty('__earlySession'));
    if (next) useAuthStore.getState().setAccessToken(next);
    else useAuthStore.getState().clearAuth();
    early.resolve(Response.json({ result: { accessToken: 'previous' } }));
    await expect(request).rejects.toMatchObject({ code: 'ERR_CANCELED' });
    expect(useAuthStore.getState().accessToken).toBe(next);
    expect(send).not.toHaveBeenCalled();
  });
});

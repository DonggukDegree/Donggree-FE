/** [공통 > 인증] 콜백과 일반 요청의 중복 갱신을 막는다. */
import axios from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { requestAccessToken } from '@/apis/auth/refreshAccessToken';

describe('쿠키 기반 액세스 토큰 요청', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('동시에 요청하더라도 같은 쿠키 인증 POST를 한 번만 보낸다', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8080');
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { result: { accessToken: 'fresh-token' } } });
    const first = requestAccessToken();
    const second = requestAccessToken();

    expect(second).toBe(first);
    await expect(first).resolves.toBe('fresh-token');
    expect(post).toHaveBeenCalledExactlyOnceWith('http://localhost:8080/auth/refresh', {}, { withCredentials: true });
  });

  it('실패한 요청이 다음 로그인 시도의 재요청을 막지 않는다', async () => {
    const post = vi
      .spyOn(axios, 'post')
      .mockRejectedValueOnce(new Error('expired session'))
      .mockResolvedValueOnce({ data: { result: { accessToken: 'fresh-token' } } });

    await expect(requestAccessToken()).rejects.toThrow('expired session');
    await expect(requestAccessToken()).resolves.toBe('fresh-token');
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('로그인 직후 먼저 시작한 요청은 한 번만 쓰고 전역에서 지운다', async () => {
    const page = { __earlyAccessToken: Promise.resolve('early-token') };
    vi.stubGlobal('window', page);
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { result: { accessToken: 'fresh-token' } } });

    await expect(requestAccessToken()).resolves.toBe('early-token');
    expect(post).not.toHaveBeenCalled();
    expect(page).not.toHaveProperty('__earlyAccessToken');
    await expect(requestAccessToken()).resolves.toBe('fresh-token');
  });

  it('먼저 시작한 요청이 실패하면 기존 요청의 오류 응답을 그대로 전달한다', async () => {
    vi.stubGlobal('window', { __earlyAccessToken: Promise.reject(new Error('early refresh failed')) });
    const suspended = { response: { status: 403, data: { code: 'AUTH403_2' } } };
    const post = vi.spyOn(axios, 'post').mockRejectedValue(suspended);

    await expect(requestAccessToken()).rejects.toBe(suspended);
    expect(post).toHaveBeenCalledOnce();
  });
});

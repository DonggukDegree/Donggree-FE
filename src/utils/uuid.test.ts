/** [공통 회귀] 보안 연결이 아니어서 crypto.randomUUID가 없어도 UUID v4를 만듦 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createUuid } from '@/utils/uuid';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('createUuid', () => {
  it('randomUUID가 있으면 그대로 사용', () => {
    expect(createUuid()).toMatch(UUID_V4);
  });

  it('randomUUID가 없으면(http IP 접속·구형 브라우저) getRandomValues로 UUID v4 생성', () => {
    const real = globalThis.crypto;
    vi.stubGlobal('crypto', { getRandomValues: (array: Uint8Array<ArrayBuffer>) => real.getRandomValues(array) });
    const ids = new Set(Array.from({ length: 50 }, createUuid));
    ids.forEach((id) => expect(id).toMatch(UUID_V4));
    expect(ids.size).toBe(50);
  });
});

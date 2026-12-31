/** [만다라트] 편집 글꼴 준비 순서와 외부 서버 장애 검증 */
import { afterEach, expect, it, vi } from 'vitest';

import { fonts, loadPreviews } from '@/utils/mandalart/fonts';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('외부 손글씨를 기다리지 않고 준비된 글꼴을 먼저 열며 한 종류의 실패를 허용한다', async () => {
  let fail!: () => void;
  const hand = new Promise<void>((_, reject) => {
    fail = () => reject(new Error('network'));
  });
  const registry = Object.assign([{ family: 'PlanHand' }], {
    load: (name: string) => (name.endsWith('PlanHand') ? hand : Promise.resolve()),
    check: (name: string) => !name.endsWith('PlanHand'),
  });
  vi.stubGlobal('document', { fonts: registry });
  const ready = vi.fn();
  const finished = loadPreviews(ready);
  await vi.waitFor(() => expect(ready).toHaveBeenCalledTimes(fonts.length - 1));
  expect(ready).not.toHaveBeenCalledWith(0);
  fail();
  await expect(finished).resolves.toBe(true);
});

it('공통 제목 글꼴이 실패하면 편집을 시작하지 않는다', async () => {
  const registry = Object.assign([{ family: 'PlanHand' }], {
    load: (name: string) => (name.endsWith('MandalartTitle') ? Promise.reject(new Error('title')) : Promise.resolve()),
    check: () => true,
  });
  vi.stubGlobal('document', { fonts: registry });
  const ready = vi.fn();
  await expect(loadPreviews(ready)).rejects.toThrow('title');
  expect(ready).not.toHaveBeenCalled();
});

/** [올해의 어워즈] 기기 파일 공유와 지원 여부 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { sharePoster } from '@/utils/awards/output';

describe('어워즈 포스터 공유', () => {
  const file = new File(['poster'], '2026-my-awards.jpg', { type: 'image/jpeg' });
  afterEach(() => vi.unstubAllGlobals());
  it('링크나 사진 원본 없이 포스터 파일 하나만 전달한다', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const canShare = vi.fn().mockReturnValue(true);
    vi.stubGlobal('navigator', { share, canShare });
    await expect(sharePoster(file)).resolves.toBe('shared');
    expect(canShare).toHaveBeenCalledWith({ files: [file] });
    expect(share).toHaveBeenCalledWith({ files: [file] });
  });
  it('파일 공유를 지원하지 않으면 공유창을 열지 않는다', async () => {
    const share = vi.fn();
    vi.stubGlobal('navigator', { share, canShare: () => false });
    await expect(sharePoster(file)).resolves.toBe('unsupported');
    expect(share).not.toHaveBeenCalled();
  });
  it('공유 취소와 기술적인 실패를 구분한다', async () => {
    const share = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('닫기', 'AbortError'))
      .mockRejectedValueOnce(new Error());
    vi.stubGlobal('navigator', { share, canShare: () => true });
    await expect(sharePoster(file)).resolves.toBe('cancelled');
    await expect(sharePoster(file)).resolves.toBe('failed');
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';

import { shareText } from '@/utils/share/shareText';

const setup = ({ coarse, share }: { coarse: boolean; share?: (data: ShareData) => Promise<void> }) => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('window', { matchMedia: () => ({ matches: coarse }) });
  vi.stubGlobal('navigator', { share, clipboard: { writeText } });
  return writeText;
};

describe('결과 텍스트 공유', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('터치 기기에서는 기기 공유 화면으로 보낸다', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const writeText = setup({ coarse: true, share });
    await expect(shareText('결과')).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith({ text: '결과' });
    expect(writeText).not.toHaveBeenCalled();
  });

  it('공유 화면을 닫으면 복사하지 않고 취소로 본다', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('닫음', 'AbortError'));
    const writeText = setup({ coarse: true, share });
    await expect(shareText('결과')).resolves.toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('PC는 공유를 지원해도 텍스트 복사로 끝낸다', async () => {
    const share = vi.fn();
    const writeText = setup({ coarse: false, share });
    await expect(shareText('결과')).resolves.toBe('copied');
    expect(share).not.toHaveBeenCalled();
    expect(writeText).toHaveBeenCalledWith('결과');
  });

  it('공유를 지원하지 않는 휴대폰 브라우저는 복사한다', async () => {
    const writeText = setup({ coarse: true });
    await expect(shareText('결과')).resolves.toBe('copied');
    expect(writeText).toHaveBeenCalled();
  });
});

/** [올해의 어워즈] 기기 파일 공유와 지원 여부 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { awardShareText } from '@/utils/awards/copyLink';
import { downloadPoster, shareAwardInvitation, sharePoster, usesAwardShareSheet } from '@/utils/awards/output';

describe('어워즈 포스터 공유', () => {
  const file = new File(['poster'], '2026-my-awards.jpg', { type: 'image/jpeg' });
  afterEach(() => vi.unstubAllGlobals());
  const text = awardShareText('https://donggree.site');
  it('완성한 JPEG와 링크 초대 문구를 한 번에 전달한다', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const canShare = vi.fn().mockReturnValue(true);
    vi.stubGlobal('navigator', { share, canShare });
    await expect(sharePoster(file, text)).resolves.toBe('shared');
    expect(canShare).toHaveBeenCalledWith({ files: [file], text });
    expect(share).toHaveBeenCalledWith({ files: [file], text });
  });
  it('함께 보낼 수 없으면 문구를 빼고 사진만 공유한다', async () => {
    const share = vi.fn();
    vi.stubGlobal('navigator', { share, canShare: (data: ShareData) => !!data.files && !data.text });
    await expect(sharePoster(file, text)).resolves.toBe('shared');
    expect(share).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledWith({ files: [file] });
  });
  it('아이폰에서 새 탭이 차단돼도 편집 탭을 이동하지 않는다', () => {
    const open = vi.fn().mockReturnValue(null);
    vi.stubGlobal('window', { open });
    vi.stubGlobal('navigator', { userAgent: 'iPhone' });
    expect(downloadPoster(file)).toBe('blocked');
    expect(open).toHaveBeenCalledWith('', '_blank');
  });
  it('파일 공유를 지원하지 않으면 공유창을 열지 않는다', async () => {
    const share = vi.fn();
    vi.stubGlobal('navigator', { share, canShare: () => false });
    await expect(sharePoster(file, text)).resolves.toBe('unsupported');
    expect(share).not.toHaveBeenCalled();
  });
  it('공유 취소와 기술적인 실패를 구분한다', async () => {
    const share = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('닫기', 'AbortError'))
      .mockRejectedValueOnce(new Error());
    vi.stubGlobal('navigator', { share, canShare: () => true });
    await expect(sharePoster(file, text)).resolves.toBe('cancelled');
    await expect(sharePoster(file, text)).resolves.toBe('failed');
  });
});

describe('어워즈 시작 링크 공유', () => {
  const text = awardShareText('https://donggree.site/awards?example=1#poster');
  afterEach(() => vi.unstubAllGlobals());

  it('초대 문구와 시작 주소만 포함한다', () => {
    expect(text).toBe(
      '🏆 2026 올해의 어워즈\n올해를 딱 6장의 사진으로 남긴다면?\n🔗 같이 만들기 https://donggree.site/awards?utm_source=donggree&utm_medium=share&utm_campaign=awards_2026&utm_content=link',
    );
  });
  it('파일 공유를 지원하지 않아도 초대 문구를 공유할 수 있다', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share });
    await expect(shareAwardInvitation(text)).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith({ text });
  });
  it('공유를 취소하면 클립보드를 변경하지 않는다', async () => {
    const writeText = vi.fn();
    const share = vi.fn().mockRejectedValue(new DOMException('취소', 'AbortError'));
    vi.stubGlobal('navigator', { share, clipboard: { writeText } });
    await expect(shareAwardInvitation(text)).resolves.toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });
  it('휴대폰에서 공유창을 열 수 없어도 자동 복사하지 않는다', async () => {
    const writeText = vi.fn();
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    await expect(shareAwardInvitation(text)).resolves.toBe('unsupported');
    vi.stubGlobal('navigator', { share: vi.fn().mockRejectedValue(new Error()), clipboard: { writeText } });
    await expect(shareAwardInvitation(text)).resolves.toBe('failed');
    expect(writeText).not.toHaveBeenCalled();
  });
  it.each([true, false])('게임과 동일한 터치 기기 기준으로 공유창 사용을 결정한다 (%s)', (touch) => {
    const matchMedia = vi.fn(() => ({ matches: touch }));
    vi.stubGlobal('window', { matchMedia });
    expect(usesAwardShareSheet()).toBe(touch);
    expect(matchMedia).toHaveBeenCalledWith('(pointer: coarse)');
  });
});

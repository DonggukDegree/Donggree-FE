/**
 * [공통 > 공유] 결과 텍스트 공유
 * 휴대폰(터치 기기)에서는 기기 공유 화면을 띄워 카카오톡·메시지 등으로 보내고,
 * PC나 공유를 지원하지 않는 브라우저에서는 클립보드 복사로 끝낸다.
 */
export type TShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

const prefersNativeShare = () =>
  typeof navigator !== 'undefined' &&
  typeof navigator.share === 'function' &&
  typeof window !== 'undefined' &&
  window.matchMedia?.('(pointer: coarse)').matches === true;

export const shareText = async (text: string): Promise<TShareResult> => {
  if (prefersNativeShare()) {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (error) {
      // 사용자가 공유 화면을 닫은 경우는 실패로 보지 않는다. 그 밖의 오류는 복사로 대신한다.
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
};

/** [올해의 어워즈] 사진과 파일명은 외부로 전송하지 않고 완성본만 기기 공유창에 전달 */
import { trackEvent } from '@/utils/analytics/analytics';

export const reportAwardError = (code: 'AWARDS_PHOTO' | 'AWARDS_EXPORT' | 'AWARDS_SHARE') =>
  trackEvent('error_shown', { error_source: 'awards', code, status: 0 });

export function downloadPoster(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    // 브라우저가 다운로드를 시작한 뒤 해제한다.
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}

export async function sharePoster(file: File) {
  const data = { files: [file] };
  try {
    if (!navigator.share || !navigator.canShare?.(data)) return 'unsupported';
    await navigator.share(data);
    return 'shared';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    return 'failed';
  }
}

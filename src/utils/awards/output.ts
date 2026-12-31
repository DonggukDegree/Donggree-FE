/** [올해의 어워즈] 원본 사진을 업로드하지 않고 완성본이나 초대 문구를 기기 공유창에 전달 */
import { trackEvent } from '@/utils/analytics/analytics';
import { openPhotoPreview } from '@/utils/share/poster';

export {
  shareInvitation as shareAwardInvitation,
  sharePoster,
  usesShareSheet as usesAwardShareSheet,
} from '@/utils/share/poster';

export const reportAwardError = (code: 'AWARDS_PHOTO' | 'AWARDS_EXPORT' | 'AWARDS_SHARE' | 'AWARDS_SAVE') =>
  trackEvent('error_shown', { error_source: 'awards', code, status: 0 });

export function downloadPoster(file: File) {
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) return openPhotoPreview(file, '올해의 어워즈', true);
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.append(link);
  try {
    link.click();
    return 'download';
  } finally {
    link.remove();
    // 브라우저가 다운로드를 시작한 뒤 해제한다.
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}

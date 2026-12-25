/** [올해의 어워즈] 원본 사진을 업로드하지 않고 완성본이나 초대 문구를 기기 공유창에 전달 */
import { trackEvent } from '@/utils/analytics/analytics';

export const reportAwardError = (code: 'AWARDS_PHOTO' | 'AWARDS_EXPORT' | 'AWARDS_SHARE') =>
  trackEvent('error_shown', { error_source: 'awards', code, status: 0 });

// iOS에서는 원래 편집 탭을 이동시키지 않고 새 탭에서 사진 앱에 저장한다.
function openPhotoPreview(file: File) {
  const tab = window.open('', '_blank');
  if (!tab) return 'blocked';
  tab.opener = null;
  const doc = tab.document;
  doc.documentElement.lang = 'ko';
  doc.title = '올해의 어워즈 이미지 저장';
  const viewport = doc.createElement('meta');
  viewport.name = 'viewport';
  viewport.content = 'width=device-width, initial-scale=1';
  doc.head.append(viewport);
  const guide = doc.createElement('p');
  guide.textContent = '사진을 길게 눌러 저장한 뒤 이 탭을 닫아주세요.';
  const poster = doc.createElement('img');
  poster.alt = '완성한 올해의 어워즈';
  poster.style.cssText = 'display:block;width:100%;max-width:540px;margin:auto';
  doc.body.style.cssText = 'margin:0;text-align:center;background:#090808;color:#ffe7b5;font:14px/1.6 system-ui';
  // 새 탭이 URL을 소유하므로 닫으면 해제되고 원본 파일은 외부로 보내지 않는다.
  poster.src = doc.defaultView!.URL.createObjectURL(file);
  doc.body.append(guide, poster);
  return 'preview';
}

export function downloadPoster(file: File) {
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) return openPhotoPreview(file);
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

async function shareData(data: ShareData) {
  try {
    if (!navigator.share) return 'unsupported';
    if (data.files && !navigator.canShare) return 'unsupported';
    // 공유창을 열기 전에 조합 지원 여부를 확인해 사용자 탭 한 번에 한 창만 연다.
    if (navigator.canShare && !navigator.canShare(data)) {
      if (!data.files || !navigator.canShare({ files: data.files })) return 'unsupported';
      await navigator.share({ files: data.files });
    } else {
      await navigator.share(data);
    }
    return 'shared';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    return 'failed';
  }
}

export function sharePoster(file: File, text: string) {
  return shareData({ files: [file], text });
}

// 게임 결과 공유와 같은 기준으로 휴대폰과 PC를 구분한다.
export const usesAwardShareSheet = () => window.matchMedia('(pointer: coarse)').matches;

export function shareAwardInvitation(text: string) {
  return shareData({ text });
}

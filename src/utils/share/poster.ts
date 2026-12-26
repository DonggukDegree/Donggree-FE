// 게임 결과 공유와 같은 기준으로 휴대폰과 PC를 구분한다.
export const usesShareSheet = () => window.matchMedia('(pointer: coarse)').matches;

/** [공통 > 이미지 공유] 편집 화면을 유지하면서 저장용 이미지 탭을 연다. */
export function openPhotoPreview(file: File, title: string, dark = false) {
  const tab = window.open('', '_blank');
  if (!tab) return 'blocked';
  tab.opener = null;
  const doc = tab.document;
  doc.documentElement.lang = 'ko';
  doc.title = title + ' 이미지 저장';
  const viewport = doc.createElement('meta');
  viewport.name = 'viewport';
  viewport.content = 'width=device-width, initial-scale=1';
  doc.head.append(viewport);
  const guide = doc.createElement('p');
  guide.textContent = usesShareSheet()
    ? '사진을 길게 눌러 저장한 뒤 이 탭을 닫아주세요.'
    : '이미지를 마우스 오른쪽 버튼으로 눌러 저장해 주세요.';
  const poster = doc.createElement('img');
  poster.alt = '완성한 ' + title;
  poster.style.cssText = 'display:block;width:100%;max-width:540px;margin:auto';
  doc.body.style.cssText =
    'margin:0;text-align:center;font:14px/1.6 system-ui;' +
    (dark ? 'background:#090808;color:#ffe7b5' : 'background:white;color:#30292a');
  // 새 탭이 URL을 소유하므로 닫으면 해제되고 원본 파일은 외부로 보내지 않는다.
  poster.src = doc.defaultView!.URL.createObjectURL(file);
  doc.body.append(guide, poster);
  return 'preview';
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

export function shareInvitation(text: string) {
  return shareData({ text });
}

// 모바일 WebKit에서는 읽기 전용 텍스트의 선택 범위를 명시해야 한다.
export function selectInvitation(input: HTMLTextAreaElement) {
  input.select();
  input.setSelectionRange(0, input.value.length);
}

export async function copyInvitation(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 복사 권한이 없으면 사용자가 직접 선택할 수 있도록 주소를 표시한다.
      return false;
    }
  }
  // LAN의 HTTP 주소처럼 Clipboard API가 없는 환경에서만 기존 선택 복사를 사용한다.
  const input = document.createElement('textarea');
  const previous = document.activeElement;
  input.readOnly = true;
  input.value = text;
  input.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
  document.body.append(input);
  try {
    selectInvitation(input);
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    input.remove();
    if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
  }
}

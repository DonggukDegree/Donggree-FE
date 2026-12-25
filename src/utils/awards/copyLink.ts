/** [올해의 어워즈] 사진, 쿼리, 해시를 제외한 시작 페이지 초대 문구 */
export function awardShareText(origin: string) {
  const url = new URL('/awards', origin).href;
  return ['🏆 2026 올해의 어워즈', '올해를 딱 6장의 사진으로 남긴다면?', '🔗 같이 만들기 ' + url].join('\n');
}

// 모바일 WebKit에서는 읽기 전용 텍스트의 선택 범위를 명시해야 한다.
export function selectInvitation(input: HTMLTextAreaElement) {
  input.select();
  input.setSelectionRange(0, input.value.length);
}

export async function copyAwardLink(text: string) {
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

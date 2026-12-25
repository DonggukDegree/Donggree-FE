/** [올해의 어워즈] 사진, 쿼리, 해시를 포함하지 않는 시작 페이지 주소만 복사한다. */
export async function copyAwardLink(url: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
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
  input.value = url;
  input.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
  document.body.append(input);
  try {
    input.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    input.remove();
    if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
  }
}

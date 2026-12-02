/**
 * [울타리치기] 짧은 햅틱
 * 안드로이드 등은 진동 API를 쓰고, 진동 API가 없는 아이폰 사파리(iOS 18+)는 스위치 체크박스의 라벨을 눌러
 * 기기가 내는 햅틱을 빌려 쓴다. 사용자가 누르는 동작 안에서 불러야 울리며, 지원하지 않으면 조용히 넘어간다.
 */
let switchLabel: HTMLLabelElement | null = null;

const iosSwitch = () => {
  if (switchLabel) return switchLabel;
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = 'fence-haptic-switch';
  input.setAttribute('switch', '');
  const label = document.createElement('label');
  label.htmlFor = input.id;
  // 화면과 보조기기에 드러나지 않게 화면 밖에 둔다.
  for (const element of [input, label]) {
    element.setAttribute('aria-hidden', 'true');
    element.tabIndex = -1;
    Object.assign(element.style, { position: 'fixed', left: '-9999px', width: '1px', height: '1px', opacity: '0' });
  }
  document.body.append(input, label);
  switchLabel = label;
  return label;
};

export const haptic = () => {
  try {
    if (typeof navigator.vibrate === 'function' && navigator.vibrate(8)) return;
    iosSwitch().click();
  } catch {
    // 햅틱을 쓸 수 없는 환경은 무시한다.
  }
};

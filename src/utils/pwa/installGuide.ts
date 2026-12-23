/** [홈 화면에 추가] 기기와 브라우저에 맞는 추가 방법 고르기 */

// prompt: 버튼으로 바로 추가 / ios, android: 브라우저 메뉴에서 직접 추가 / inApp: 앱 안의 브라우저라 다른 브라우저로 열어야 함
export type TInstallMethod = 'prompt' | 'ios' | 'android' | 'inApp';

export interface IInstallEnvironment {
  userAgent: string;
  maxTouchPoints: number;
  isStandalone: boolean;
  hasPrompt: boolean;
}

const IN_APP = /KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER\(inapp|everytimeApp|DaumApps|; wv\)/i;

/** 이미 홈 화면에서 열었거나 추가할 방법이 없는 브라우저(PC 등)면 null */
export const getInstallMethod = (environment: IInstallEnvironment): TInstallMethod | null => {
  const { userAgent, maxTouchPoints, isStandalone, hasPrompt } = environment;
  if (isStandalone) return null;
  // 아이패드는 맥으로 표시되므로 터치 여부로 구분한다.
  const isIos = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  const isAndroid = /Android/.test(userAgent);
  if ((isIos || isAndroid) && IN_APP.test(userAgent)) return 'inApp';
  if (hasPrompt) return 'prompt';
  if (isIos) return 'ios';
  return isAndroid ? 'android' : null;
};

/** 앱 안의 브라우저에서 기본 브라우저로 여는 주소. 여는 방법이 없는 앱이면 null */
export const getExternalBrowserUrl = (userAgent: string, url: string): string | null => {
  if (/KAKAOTALK/i.test(userAgent)) return `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}`;
  if (/Android/.test(userAgent)) {
    const { host, pathname, protocol } = new URL(url);
    return `intent://${host}${pathname}#Intent;scheme=${protocol.slice(0, -1)};end`;
  }
  return null;
};

const REST_DAYS = 30;

/** 홈에서 저절로 뜨는 안내는 한 번 보여 준 뒤 30일 동안 쉰다. */
export const canShowInstallGuide = (lastShownAt: string | null, now: number): boolean => {
  const shownAt = Number(lastShownAt);
  return !shownAt || now - shownAt >= REST_DAYS * 24 * 60 * 60 * 1000;
};

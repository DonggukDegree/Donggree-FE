/**
 * [전역 상태] 홈 화면에 추가
 * 브라우저가 주는 설치 기회(beforeinstallprompt)는 화면이 뜨기 전에 한 번만 올 수 있어 앱 시작 때부터 받아 둔다.
 */
import { create } from 'zustand';

import { FEATURES } from '@/constants/features';
import { trackEvent } from '@/utils/analytics/analytics';
import { getInstallMethod, type TInstallMethod } from '@/utils/pwa/installGuide';

// 표준 타입에 없는 Chrome, 삼성 인터넷 이벤트
interface IBeforeInstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface IInstallState {
  prompt: IBeforeInstallPromptEvent | null;
  isInstalled: boolean;
}

export const useInstallStore = create<IInstallState>(() => ({ prompt: null, isInstalled: false }));

/** 홈 화면에 추가한 앱으로 열었는지. iOS 예전 버전은 navigator.standalone만 알려 준다. */
export const isStandaloneApp = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const resolveMethod = ({ prompt, isInstalled }: IInstallState): TInstallMethod | null =>
  FEATURES.PWA && !isInstalled
    ? getInstallMethod({
        userAgent: navigator.userAgent,
        maxTouchPoints: navigator.maxTouchPoints,
        isStandalone: isStandaloneApp(),
        hasPrompt: prompt !== null,
      })
    : null;

/** 지금 이 기기에서 홈 화면에 추가하는 방법. 이미 추가했거나 방법이 없으면 null */
export const useInstallMethod = () => useInstallStore(resolveMethod);

/** 브라우저의 추가 창을 띄운다. 한 번 쓴 기회는 다시 쓸 수 없어 비운다. */
export const requestInstall = async () => {
  const { prompt } = useInstallStore.getState();
  if (!prompt) return false;
  useInstallStore.setState({ prompt: null });
  try {
    const { outcome } = await prompt.prompt();
    return outcome === 'accepted';
  } catch {
    return false;
  }
};

// 출시 전에는 별도 파비콘 파일이 없어도 기존 아이콘을 유지한다.
const favicons = import.meta.glob<string>('/src/assets/brand/pwa/favicon.svg', {
  eager: true,
  import: 'default',
  query: '?url',
});

/** 설치 창에서 처음 보이거나 30분 이상 숨겨졌다가 돌아올 때 한 번 기록한다. */
const observeAppOpen = () => {
  if (!isStandaloneApp()) return;
  let hiddenAt: number | undefined;
  let opened = false;
  const onVisibilityChange = () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      return;
    }
    if (!opened || (hiddenAt !== undefined && Date.now() - hiddenAt >= 30 * 60_000)) {
      trackEvent('pwa_open');
      opened = true;
    }
    hiddenAt = undefined;
  };
  onVisibilityChange();
  document.addEventListener('visibilitychange', onVisibilityChange);
};

/** 앱 시작 때 한 번. 출시 전에는 매니페스트도 붙이지 않아 지금과 똑같이 동작한다. */
export const initInstall = () => {
  if (!FEATURES.PWA) return;
  observeAppOpen();
  const favicon = favicons['/src/assets/brand/pwa/favicon.svg'];
  if (favicon) document.querySelector('link[rel="icon"]')?.setAttribute('href', favicon);
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = '/manifest.webmanifest';
  document.head.append(link);
  document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute('href', '/app-icon-180.png');

  window.addEventListener('beforeinstallprompt', (event) => {
    // 브라우저가 띄우는 작은 안내 대신 동그리 안내에서 버튼을 누를 때 쓴다.
    event.preventDefault();
    useInstallStore.setState({ prompt: event as IBeforeInstallPromptEvent });
  });
  window.addEventListener('appinstalled', () => {
    trackEvent('install_complete');
    useInstallStore.setState({ prompt: null, isInstalled: true });
  });
};

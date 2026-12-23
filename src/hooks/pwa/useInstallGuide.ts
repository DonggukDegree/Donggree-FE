/** [홈 > 홈 화면에 추가] 추가할 수 있는 휴대폰에 30일에 한 번 안내를 띄운다. 다른 모달이 있으면 다음 방문으로 미룬다. */
import { useEffect } from 'react';

import { useInstallMethod } from '@/stores/installStore';
import { useModalStore } from '@/stores/modalStore';
import { canShowInstallGuide } from '@/utils/pwa/installGuide';

const STORAGE_KEY = 'donggree.install.shownAt';
const DELAY_MS = 2500;

const claimInstallGuide = () => {
  try {
    if (!canShowInstallGuide(localStorage.getItem(STORAGE_KEY), Date.now())) return false;
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
    return true;
  } catch {
    // 언제 보여 줬는지 기억할 수 없으면 매번 뜨지 않도록 띄우지 않는다.
    return false;
  }
};

export default function useInstallGuide() {
  const canInstall = useInstallMethod() !== null;

  useEffect(() => {
    if (!canInstall) return;
    const timer = window.setTimeout(() => {
      const modal = useModalStore.getState();
      const isPhone = window.matchMedia('(max-width: 1023px)').matches;
      if (isPhone && modal.type === null && claimInstallGuide()) modal.openInstall('home');
    }, DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [canInstall]);

  useEffect(
    () => () => {
      // 홈을 벗어난 뒤 다른 화면까지 안내가 따라가지 않도록 닫는다.
      const modal = useModalStore.getState();
      if (modal.type === 'install') modal.closeModal();
    },
    [],
  );
}

/** [홈] 진입마다 한 번 표시하며, 이미 열린 모달이 닫힌 뒤 안내한다. */
import { useEffect, useRef } from 'react';

import { useModalStore } from '@/stores/modalStore';
import { isInstagramAnnouncementDismissed } from '@/utils/home/instagramAnnouncement';

export default function useInstagramAnnouncement() {
  const shown = useRef(false);
  const modalType = useModalStore((state) => state.type);

  useEffect(() => {
    if (modalType !== null || shown.current || isInstagramAnnouncementDismissed()) return;
    const timer = window.setTimeout(() => {
      const modal = useModalStore.getState();
      if (modal.type !== null || isInstagramAnnouncementDismissed()) return;
      shown.current = true;
      modal.openInstagramAnnouncement();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [modalType]);

  useEffect(
    () => () => {
      const modal = useModalStore.getState();
      if (modal.type === 'instagramAnnouncement') modal.closeModal();
    },
    [],
  );
}

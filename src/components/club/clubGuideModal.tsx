/**
 * [동아리] 동아리 쇼핑 사용 설명 모달
 * 동아리 쇼핑에 처음 들어오면 자동으로, 이후에는 목록의 ? 버튼으로 연다. 틀은 공용 GuideModal.
 * 언제든 ×·배경·Esc로 닫을 수 있고 마지막 단계는 "확인"으로 닫는다. 어떻게 닫든 본 것으로 기록해 다시 자동으로 띄우지 않는다.
 */
import { useCallback } from 'react';

import ClubGuideIllustration from '@/components/club/clubGuideIllustration';
import GuideModal from '@/components/common/overlays/guideModal';
import { CLUB_GUIDE_STEPS } from '@/constants/club';
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { markClubGuideSeen } from '@/utils/club/clubGuide';

export default function ClubGuideModal() {
  const closeModal = useModalStore((state) => state.closeModal);
  const dismiss = useCallback(() => {
    markClubGuideSeen();
    closeModal();
  }, [closeModal]);

  return (
    <GuideModal
      steps={CLUB_GUIDE_STEPS}
      titleId="club-guide-title"
      renderIllustration={(step) => <ClubGuideIllustration kind={step.illustration} />}
      dismissible
      doneLabel="확인"
      onDismiss={dismiss}
      onDone={() => {
        trackEvent('club_guide_complete');
        dismiss();
      }}
    />
  );
}

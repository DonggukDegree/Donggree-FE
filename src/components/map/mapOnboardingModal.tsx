/**
 * [동글맵] 사용 설명 모달 (첫 방문 튜토리얼·다시 보기)
 * 지도 화면에 처음 들어오면 전역 모달로 열린다. 틀은 동아리 쇼핑과 같은 공용 GuideModal(위 애니메이션 그림, 아래 이모지 목록).
 * 첫 방문에는 배경을 눌러도 닫히지 않으며 "시작하기"를 눌러야만 닫히고 본 것으로 기록된다.
 * 지도 오른쪽 위 ? 버튼으로 다시 볼 때는 ×·배경·Esc로 언제든 닫을 수 있고, 마지막 버튼은 "확인"이다.
 */
import { useEffect } from 'react';

import GuideModal from '@/components/common/overlays/guideModal';
import MapGuideIllustration from '@/components/map/mapGuideIllustration';
import { MAP_ONBOARDING_STEPS } from '@/constants/place';
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { markMapOnboardingSeen } from '@/utils/place/mapOnboarding';

export default function MapOnboardingModal() {
  const closeModal = useModalStore((state) => state.closeModal);
  const isReplay = useModalStore((state) => state.mapOnboardingReplay);

  useEffect(() => {
    if (!isReplay) trackEvent('map_onboarding_shown');
  }, [isReplay]);

  return (
    <GuideModal
      steps={MAP_ONBOARDING_STEPS}
      titleId="map-onboarding-title"
      renderIllustration={(step) => <MapGuideIllustration kind={step.illustration} />}
      dismissible={isReplay}
      doneLabel={isReplay ? '확인' : '시작하기'}
      onDismiss={closeModal}
      onDone={() => {
        if (!isReplay) trackEvent('map_onboarding_complete');
        markMapOnboardingSeen();
        closeModal();
      }}
    />
  );
}

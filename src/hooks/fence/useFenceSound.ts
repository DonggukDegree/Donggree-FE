/** [울타리치기] 동작음 켜기·끄기 설정과 재생. 설정은 이 브라우저에 기억하고, 아이폰은 무음 모드 안내를 한 번 띄운다. */
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { trackEvent } from '@/utils/analytics/analytics';
import { playFenceSound, readFenceSoundOn, saveFenceSoundOn, type TFenceSound } from '@/utils/fence/fenceSound';
import { takeSilentNotice } from '@/utils/sound/gameAudio';

// 아이폰은 무음 모드에서 효과음이 나지 않으므로 처음 한 번만 알린다.
const noticeSilentMode = () => {
  if (takeSilentNotice()) toast('아이폰 무음 모드에서는 효과음이 나지 않아요.', { id: 'fence-silent-notice' });
};

export default function useFenceSound() {
  const [soundOn, setSoundOn] = useState(readFenceSoundOn);
  // 끌어 칠하기처럼 한 렌더 안에서 여러 번 부르는 경우에도 최신 설정을 쓰도록 ref로 읽는다.
  const soundOnRef = useRef(soundOn);
  const play = (kind: TFenceSound) => {
    if (!soundOnRef.current) return;
    noticeSilentMode();
    playFenceSound(kind);
  };
  const toggleSound = () => {
    const next = !soundOnRef.current;
    soundOnRef.current = next;
    setSoundOn(next);
    saveFenceSoundOn(next);
    if (next) {
      noticeSilentMode();
      playFenceSound('select');
    }
    trackEvent('fence_sound_toggled', { fence_sound_on: next });
  };
  return { soundOn, toggleSound, play };
}

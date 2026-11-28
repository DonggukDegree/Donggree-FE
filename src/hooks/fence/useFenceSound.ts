/** [울타리치기] 동작음 켜기·끄기 설정과 재생. 설정은 이 브라우저에 기억한다. */
import { useRef, useState } from 'react';

import { trackEvent } from '@/utils/analytics/analytics';
import { playFenceSound, readFenceSoundOn, saveFenceSoundOn, type TFenceSound } from '@/utils/fence/fenceSound';

export default function useFenceSound() {
  const [soundOn, setSoundOn] = useState(readFenceSoundOn);
  // 끌어 칠하기처럼 한 렌더 안에서 여러 번 부르는 경우에도 최신 설정을 쓰도록 ref로 읽는다.
  const soundOnRef = useRef(soundOn);
  const play = (kind: TFenceSound) => {
    if (soundOnRef.current) playFenceSound(kind);
  };
  const toggleSound = () => {
    const next = !soundOnRef.current;
    soundOnRef.current = next;
    setSoundOn(next);
    saveFenceSoundOn(next);
    if (next) playFenceSound('select');
    trackEvent('fence_sound_toggled', { fence_sound_on: next });
  };
  return { soundOn, toggleSound, play };
}

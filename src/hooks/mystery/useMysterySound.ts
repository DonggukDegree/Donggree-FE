/** [정각원의 비밀] 효과음 켜기·끄기 설정과 재생. 설정은 울타리치기와 따로 이 브라우저에 기억한다. */
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { trackEvent } from '@/utils/analytics/analytics';
import { playMysterySound, preloadMysterySounds, type TMysterySound } from '@/utils/mystery/mysterySound';
import { readSoundOn, saveSoundOn, takeSilentNotice } from '@/utils/sound/gameAudio';

const KEY = 'mystery:sound';

// 아이폰은 무음 모드에서 효과음이 나지 않으므로 처음 한 번만 알린다(울타리치기와 공통).
const noticeSilentMode = () => {
  if (takeSilentNotice()) toast('아이폰 무음 모드에서는 효과음이 나지 않아요.', { id: 'mystery-silent-notice' });
};

export default function useMysterySound() {
  const [soundOn, setSoundOn] = useState(() => readSoundOn(KEY));
  // 카드를 쓸며 넘길 때처럼 연달아 부를 때도 최신 설정을 쓰도록 ref로 읽는다.
  const soundOnRef = useRef(soundOn);
  // 오디오는 사용자 동작 뒤에만 깨울 수 있어 화면의 첫 터치·클릭 때 녹음을 받아 둔다.
  useEffect(() => {
    const preload = () => {
      if (soundOnRef.current) preloadMysterySounds();
    };
    window.addEventListener('pointerdown', preload, { once: true, capture: true });
    return () => window.removeEventListener('pointerdown', preload, { capture: true });
  }, []);
  const play = (kind: TMysterySound) => {
    if (!soundOnRef.current) return;
    // 브라우저는 화면을 한 번이라도 누르기 전에는 소리를 막는다. 마우스를 올리기만 한 쓸어 넘기기는 그 전까지 건너뛴다.
    if (kind === 'flick' && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    noticeSilentMode();
    playMysterySound(kind);
  };
  const toggleSound = () => {
    const next = !soundOnRef.current;
    soundOnRef.current = next;
    setSoundOn(next);
    saveSoundOn(KEY, next);
    if (next) {
      noticeSilentMode();
      preloadMysterySounds();
      playMysterySound('card');
    }
    trackEvent('mystery_sound_toggled', { mystery_sound_on: next });
  };
  return { soundOn, toggleSound, play };
}

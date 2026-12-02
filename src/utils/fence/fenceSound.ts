/**
 * [울타리치기] 동작음
 * 음원 파일 없이 Web Audio로 짧은 소리를 만든다. 통통 튀면서도 또렷하게, 높은 음의 짧은 삼각파를 쓴다.
 * 재생·아이폰 무음 안내는 미니 게임 공용 재생부(utils/sound/gameAudio)를 쓴다.
 */
import { playNoise, playTones, readSoundOn, saveSoundOn, type TNoise, type TTone } from '@/utils/sound/gameAudio';

export type TFenceSound = 'fence' | 'cross' | 'erase' | 'undo' | 'hint' | 'wrong' | 'solve' | 'select';

// 소리별 음정. 높고 날카롭지 않게 중간 음역의 삼각파를 짧게 끊는다(울림 없음).
// 지우기는 음 대신 걸러 낸 잡음으로 "슥" 하고 지나가는 소리를 낸다(아래 ERASE).
const SOUNDS: Record<Exclude<TFenceSound, 'erase'>, TTone[]> = {
  fence: [{ from: 720, to: 620, duration: 0.045, type: 'triangle', gain: 0.45 }],
  cross: [{ from: 520, to: 460, duration: 0.04, type: 'triangle', gain: 0.32 }],
  undo: [{ from: 660, to: 480, duration: 0.05, type: 'triangle', gain: 0.42 }],
  select: [{ from: 1000, to: 1000, duration: 0.035, type: 'triangle', gain: 0.38 }],
  // 위반은 떨리는 사각파 대신 부드러운 사인파로 내려가는 두 음
  wrong: [
    { from: 392, to: 370, duration: 0.09, type: 'sine', gain: 0.4 },
    { from: 311, to: 294, duration: 0.12, type: 'sine', gain: 0.38, delay: 0.09 },
  ],
  hint: [
    { from: 1046, to: 1046, duration: 0.07, type: 'triangle', gain: 0.45 },
    { from: 1568, to: 1568, duration: 0.1, type: 'triangle', gain: 0.42, delay: 0.07 },
  ],
  solve: [784, 988, 1175, 1568].map((note, i) => ({
    from: note,
    to: note,
    duration: i === 3 ? 0.16 : 0.07,
    type: 'triangle' as OscillatorType,
    gain: 0.5,
    delay: i * 0.08,
  })),
};

const KEY = 'fence:sound';

export const readFenceSoundOn = () => readSoundOn(KEY);
export const saveFenceSoundOn = (on: boolean) => saveSoundOn(KEY, on);

// 짧은 잡음을 높은 대역에서 낮은 대역으로 훑어 지우개처럼 "슥" 하는 소리를 낸다.
const ERASE: TNoise = { duration: 0.11, filter: 'bandpass', from: 3200, to: 900, gain: 0.16, q: 0.9 };

export const playFenceSound = (sound: TFenceSound) => {
  if (sound === 'erase') playNoise(ERASE);
  else playTones(SOUNDS[sound]);
};

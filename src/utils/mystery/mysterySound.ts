/**
 * [정각원의 비밀] 효과음
 * 카드 스르륵·두루마리 종이 소리는 CC0 녹음(public/sounds/mystery)을 쓰고,
 * (Kenney Casino Audio card-slide-4·5 → card-1·2, Kenney RPG Audio bookFlip1 → scroll. 앞 무음 자르기·끝 줄이기·음량 맞춤, 모노 22kHz WAV)
 * 녹음을 아직 못 받았거나 받지 못하면 걸러 낸 잡음으로 비슷하게 대신한다. 성공·실패음은 합성한다.
 */
import { loadSample, playNoise, playSample, playTones, type TNoise, type TTone } from '@/utils/sound/gameAudio';

export type TMysterySound = 'card' | 'flick' | 'scroll' | 'win' | 'lose';

const CARD_SAMPLES = ['/sounds/mystery/card-1.wav', '/sounds/mystery/card-2.wav'];
const SCROLL_SAMPLE = '/sounds/mystery/scroll.wav';

// 녹음 대신 낼 소리. 카드는 짧게 미끄러지는 "슥", 두루마리는 길게 풀리는 "사르륵".
const CARD_NOISE: TNoise = { duration: 0.13, filter: 'bandpass', from: 2600, to: 1100, gain: 0.14, q: 1.1 };
const FLICK_NOISE: TNoise = { duration: 0.06, filter: 'bandpass', from: 3400, to: 2200, gain: 0.07, q: 1.4 };
const SCROLL_NOISE: TNoise = {
  duration: 0.5,
  filter: 'bandpass',
  from: 900,
  to: 3800,
  gain: 0.12,
  q: 0.7,
  attack: 0.08,
};

// 성공은 맑게 올라가는 네 음 뒤 긴 울림, 실패는 천천히 내려앉는 세 음.
const TONES: Record<'win' | 'lose', TTone[]> = {
  win: [
    ...[784, 988, 1175].map((note, i) => ({
      from: note,
      to: note,
      duration: 0.12,
      type: 'triangle' as OscillatorType,
      gain: 0.42,
      delay: i * 0.1,
    })),
    { from: 1568, to: 1568, duration: 0.9, type: 'sine', gain: 0.5, delay: 0.3 },
    { from: 2349, to: 2349, duration: 0.7, type: 'sine', gain: 0.16, delay: 0.3 },
  ],
  lose: [
    { from: 392, to: 386, duration: 0.24, type: 'sine', gain: 0.4 },
    { from: 330, to: 324, duration: 0.24, type: 'sine', gain: 0.38, delay: 0.22 },
    { from: 262, to: 247, duration: 0.7, type: 'sine', gain: 0.4, delay: 0.44 },
  ],
};

// 전체 음량(사용자 QA 후 약 70%로 낮춤). 녹음·합성 모두 여기에 곱한다.
const VOLUME = 0.7;

const pick = (urls: string[]) => urls[Math.floor(Math.random() * urls.length)] ?? urls[0] ?? '';

/** 녹음을 미리 받아 둔다. 첫 사용자 동작 뒤에 부른다. */
export const preloadMysterySounds = () => {
  [...CARD_SAMPLES, SCROLL_SAMPLE].forEach((url) => void loadSample(url));
};

export const playMysterySound = (sound: TMysterySound) => {
  if (sound === 'win' || sound === 'lose') {
    playTones(TONES[sound].map((tone) => ({ ...tone, gain: tone.gain * VOLUME })));
    return;
  }
  if (sound === 'scroll') {
    if (!playSample(SCROLL_SAMPLE, { gain: 0.9 * VOLUME }))
      playNoise({ ...SCROLL_NOISE, gain: SCROLL_NOISE.gain * VOLUME });
    return;
  }
  // 카드 위를 쓸며 넘길 때는 같은 녹음을 작고 빠르게 낸다.
  const flick = sound === 'flick';
  const played = playSample(pick(CARD_SAMPLES), { gain: (flick ? 0.35 : 0.9) * VOLUME, rate: flick ? 1.25 : 1 });
  if (!played) {
    const noise = flick ? FLICK_NOISE : CARD_NOISE;
    playNoise({ ...noise, gain: noise.gain * VOLUME });
  }
};

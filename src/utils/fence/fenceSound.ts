/**
 * [울타리치기] 동작음
 * 음원 파일 없이 Web Audio로 짧은 소리를 만든다. 통통 튀면서도 또렷하게, 높은 음의 짧은 삼각파를 쓴다.
 * 브라우저는 사용자 동작 뒤에만 소리를 허용하므로 첫 탭에서 오디오를 깨우고, 지원하지 않거나 막히면 조용히 넘어간다.
 */
export type TFenceSound = 'fence' | 'cross' | 'erase' | 'undo' | 'hint' | 'wrong' | 'solve' | 'select';

type TTone = { from: number; to: number; duration: number; type: OscillatorType; gain: number; delay?: number };

// 소리별 음정. 높고 날카롭지 않게 중간 음역의 삼각파를 짧게 끊는다(울림 없음).
// 지우기는 음 대신 걸러 낸 잡음으로 "슥" 하고 지나가는 소리를 낸다(아래 sweep).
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
let context: AudioContext | null = null;
let output: AudioNode | null = null;

// 아이폰은 Web Audio를 알림음처럼 다뤄 무음 스위치를 켜면 소리가 나지 않는다.
// iOS 17+는 오디오 세션을 미디어 재생(playback)으로 바꾸고, 그 전 버전은 무음 미디어를 반복 재생해 같은 효과를 낸다.
const SILENT_WAV =
  'data:audio/wav;base64,UklGRvQHAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YdAHAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
let mediaSession = false;
const enableMediaPlayback = () => {
  if (mediaSession) return;
  mediaSession = true;
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) {
    session.type = 'playback';
    return;
  }
  const keepAlive = new Audio(SILENT_WAV);
  keepAlive.loop = true;
  keepAlive.setAttribute('playsinline', '');
  void keepAlive.play().catch(() => {
    mediaSession = false;
  });
};

// 크게 키워도 깨지지 않도록 컴프레서를 거쳐 내보낸다.
const audio = () => {
  if (typeof window === 'undefined') return null;
  enableMediaPlayback();
  const Ctor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!context) {
    context = new Ctor();
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.002;
    compressor.release.value = 0.05;
    compressor.connect(context.destination);
    output = compressor;
  }
  if (context.state === 'suspended') void context.resume();
  return context;
};

export const readFenceSoundOn = () => {
  try {
    return localStorage.getItem(KEY) !== '0';
  } catch {
    return true;
  }
};

export const saveFenceSoundOn = (on: boolean) => {
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    // 저장 실패 시 이번 방문 동안만 적용된다.
  }
};

// 짧은 잡음을 높은 대역에서 낮은 대역으로 훑어 지우개처럼 "슥" 하는 소리를 낸다.
const sweep = (ctx: AudioContext) => {
  const duration = 0.11;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.9;
  const at = ctx.currentTime;
  filter.frequency.setValueAtTime(3200, at);
  filter.frequency.exponentialRampToValueAtTime(900, at + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.16, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  noise
    .connect(filter)
    .connect(gain)
    .connect(output ?? ctx.destination);
  noise.start(at);
  noise.stop(at + duration);
};

export const playFenceSound = (sound: TFenceSound) => {
  try {
    const ctx = audio();
    if (!ctx) return;
    if (sound === 'erase') {
      sweep(ctx);
      return;
    }
    const start = ctx.currentTime;
    for (const tone of SOUNDS[sound]) {
      const at = start + (tone.delay ?? 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type;
      osc.frequency.setValueAtTime(tone.from, at);
      osc.frequency.exponentialRampToValueAtTime(tone.to, at + tone.duration);
      // 4ms에 바로 올라가 짧게 끊기는 포락선으로 꼬리 울림 없이 또렷하게 들리게 한다.
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(tone.gain, at + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + tone.duration);
      osc.connect(gain).connect(output ?? ctx.destination);
      osc.start(at);
      osc.stop(at + tone.duration + 0.01);
    }
  } catch {
    // 오디오를 쓸 수 없는 환경은 소리 없이 진행한다.
  }
};

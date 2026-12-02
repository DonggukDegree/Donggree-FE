/**
 * [미니 게임 공용] Web Audio 효과음 재생부
 * 울타리치기·정각원의 비밀이 같은 오디오 하나와 컴프레서를 함께 쓴다.
 * 브라우저는 사용자 동작 뒤에만 소리를 허용하므로 첫 탭에서 오디오를 깨우고, 지원하지 않거나 막히면 조용히 넘어간다.
 * 아이폰은 효과음이 무음 스위치를 따른다(미디어 재생으로 잡지 않아 듣던 음악을 끊지 않는다).
 */
export type TTone = { from: number; to: number; duration: number; type: OscillatorType; gain: number; delay?: number };
export type TNoise = {
  duration: number;
  filter: BiquadFilterType;
  from: number;
  to: number;
  gain: number;
  q?: number;
  attack?: number;
};

// 울타리치기에서 먼저 쓰던 키를 그대로 써서 이미 안내를 본 사람에게 다시 띄우지 않는다.
const SILENT_NOTICE_KEY = 'fence:silent-notice';

export const isIOS = () =>
  typeof navigator !== 'undefined' &&
  (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/** 아이폰에서 처음 소리를 낼 때 한 번만 무음 모드 안내가 필요한지(두 게임 공통). */
export const takeSilentNotice = () => {
  if (!isIOS()) return false;
  try {
    if (localStorage.getItem(SILENT_NOTICE_KEY)) return false;
    localStorage.setItem(SILENT_NOTICE_KEY, '1');
    return true;
  } catch {
    return false;
  }
};

/** 게임별 소리 켜기·끄기 설정. 기본은 켜짐. */
export const readSoundOn = (key: string) => {
  try {
    return localStorage.getItem(key) !== '0';
  } catch {
    return true;
  }
};

export const saveSoundOn = (key: string, on: boolean) => {
  try {
    localStorage.setItem(key, on ? '1' : '0');
  } catch {
    // 저장 실패 시 이번 방문 동안만 적용된다.
  }
};

let context: AudioContext | null = null;
let output: AudioNode | null = null;

// 크게 키워도 깨지지 않도록 컴프레서를 거쳐 내보낸다.
export const gameAudio = () => {
  if (typeof window === 'undefined') return null;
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

const destination = (ctx: AudioContext) => output ?? ctx.destination;

/** 짧은 음 여러 개. 4ms에 바로 올라가 지정한 길이에 맞춰 사라지는 포락선이라 꼬리 울림 없이 또렷하다. */
export const playTones = (tones: TTone[]) => {
  try {
    const ctx = gameAudio();
    if (!ctx) return;
    const start = ctx.currentTime;
    for (const tone of tones) {
      const at = start + (tone.delay ?? 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type;
      osc.frequency.setValueAtTime(tone.from, at);
      osc.frequency.exponentialRampToValueAtTime(tone.to, at + tone.duration);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(tone.gain, at + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + tone.duration);
      osc.connect(gain).connect(destination(ctx));
      osc.start(at);
      osc.stop(at + tone.duration + 0.01);
    }
  } catch {
    // 오디오를 쓸 수 없는 환경은 소리 없이 진행한다.
  }
};

/** 걸러 낸 잡음을 한 대역에서 다른 대역으로 훑어 "슥"·"사락" 같은 소리를 낸다. */
export const playNoise = (noise: TNoise) => {
  try {
    const ctx = gameAudio();
    if (!ctx) return;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * noise.duration), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = noise.filter;
    filter.Q.value = noise.q ?? 0.9;
    const at = ctx.currentTime;
    filter.frequency.setValueAtTime(noise.from, at);
    filter.frequency.exponentialRampToValueAtTime(noise.to, at + noise.duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(noise.gain, at + (noise.attack ?? 0.02));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + noise.duration);
    source.connect(filter).connect(gain).connect(destination(ctx));
    source.start(at);
    source.stop(at + noise.duration);
  } catch {
    // 오디오를 쓸 수 없는 환경은 소리 없이 진행한다.
  }
};

// 녹음 파일은 주소별로 한 번만 받아 풀어 둔다. 실패한 주소는 null로 기억해 다시 받지 않는다.
const samples = new Map<string, AudioBuffer | null | Promise<AudioBuffer | null>>();

/** 녹음 파일을 미리 받아 둔다. 오디오가 깨어 있어야 하므로 사용자 동작 뒤에 부른다. */
export const loadSample = (url: string) => {
  const cached = samples.get(url);
  if (cached !== undefined) return Promise.resolve(cached);
  const ctx = gameAudio();
  if (!ctx) return Promise.resolve(null);
  const loading = fetch(url)
    .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status)))))
    .then((data) => ctx.decodeAudioData(data))
    .catch(() => null)
    .then((buffer) => {
      samples.set(url, buffer);
      return buffer;
    });
  samples.set(url, loading);
  return loading;
};

/** 받아 둔 녹음을 재생한다. 아직 없으면 받기 시작하고 false를 돌려줘 부르는 쪽이 대신할 소리를 내게 한다. */
export const playSample = (url: string, { gain = 1, rate = 1 }: { gain?: number; rate?: number } = {}) => {
  try {
    const buffer = samples.get(url);
    const ctx = gameAudio();
    if (!ctx) return false;
    if (!(buffer instanceof AudioBuffer)) {
      if (buffer === undefined) void loadSample(url);
      return false;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const volume = ctx.createGain();
    volume.gain.value = gain;
    source.connect(volume).connect(destination(ctx));
    source.start();
    return true;
  } catch {
    return false;
  }
};

/**
 * [새 홈] 캐릭터 모션 그림
 * 새 모션을 다 받은 뒤 바꾼다. 자세가 이어지면 그대로, 아니면 웅크렸다 펴는 사이에 바꿔 겹쳐 보이지 않게 한다.
 * 정지 그림은 동작의 중간 장면이라 바로 이어지지 않으므로, 첫 모션이 늦을 때만 먼저 보인다.
 * 움직임 줄이기를 켜면 정지 그림만 쓴다.
 */
import { useEffect, useRef, useState } from 'react';

import { isSeamless, type TMotion, WIDE_MOTIONS } from '@/constants/characterMotions';

const BASE = import.meta.env.VITE_HOME_CHARACTER_URL;
const getStill = (motion: TMotion) => `${BASE}/still/4-${motion}.webp`;

const files = new Map<TMotion, Promise<Blob>>();
const loadMotion = (motion: TMotion) => {
  const cached = files.get(motion);
  if (cached) return cached;
  const file = fetch(`${BASE}/motion/4-${motion}.webp`).then((response) => {
    if (!response.ok) throw new Error(`motion ${response.status}`);
    return response.blob();
  });
  files.set(motion, file);
  // 실패한 것은 다음 차례에 다시 받는다.
  file.catch(() => files.delete(motion));
  return file;
};

const STILL_DELAY_MS = 1_500; // 첫 모션이 이보다 늦으면 정지 그림을 먼저 보인다
const WAITING_MS = 800; // 첫 장면이 곧 정해지므로 기본 동작을 잠깐 미룬다

type TPhase = 'loading' | 'appear' | 'shown' | 'land' | 'crouch';

interface ILayer {
  id: string;
  playId: number;
  motion: TMotion;
  src: string;
  isStill: boolean;
  phase: TPhase;
}

/** 다 받은 그림을 보이고, 보이던 그림은 바로 빼거나 웅크리게 한다. */
const reveal = (layers: ILayer[], id: string, isStillOnly: boolean): ILayer[] => {
  const next = layers.find((layer) => layer.id === id);
  if (!next) return layers;
  const shown = layers.findLast((layer) => layer.phase !== 'loading' && layer.id !== id);
  if (!shown) return [{ ...next, phase: 'appear' }];
  if (isStillOnly || (!shown.isStill && isSeamless(shown.motion, next.motion))) return [{ ...next, phase: 'shown' }];
  return [
    { ...shown, phase: 'crouch' },
    { ...next, phase: 'land' },
  ];
};

interface ICharacterMotionProps {
  motion: TMotion;
  nextMotion: TMotion; // 바꿀 때 기다리지 않게 미리 받을 모션
  isWaiting: boolean; // 첫 장면을 정할 정보를 기다리는지
  playId: number;
  onLoaded: (playId: number) => void;
}

export default function CharacterMotion({ motion, nextMotion, isWaiting, playId, onLoaded }: ICharacterMotionProps) {
  const [isStillOnly] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [layers, setLayers] = useState<ILayer[]>([]);
  const latest = useRef(playId);
  const hasShown = useRef(false);

  useEffect(() => {
    latest.current = playId;
    let isCanceled = false;
    let stillTimer = 0;
    const add = (src: string, isStill: boolean) =>
      setLayers((shown) => [
        ...shown.filter(({ phase }) => phase !== 'loading'),
        { id: `${playId}-${isStill ? 'still' : 'motion'}`, playId, motion, src, isStill, phase: 'loading' },
      ]);
    const load = () => {
      if (isStillOnly) {
        add(getStill(motion), true);
        return;
      }
      if (!hasShown.current) stillTimer = window.setTimeout(() => add(getStill(motion), true), STILL_DELAY_MS);
      // 같은 주소의 움직이는 그림은 브라우저가 이어서 재생하므로, 처음부터 재생하도록 매번 새 주소를 만든다.
      loadMotion(motion)
        .then((file) => !isCanceled && add(URL.createObjectURL(file), false))
        .catch(() => !isCanceled && add(getStill(motion), true))
        .finally(() => window.clearTimeout(stillTimer));
    };
    const timer = window.setTimeout(load, isWaiting ? WAITING_MS : 0);
    return () => {
      isCanceled = true;
      window.clearTimeout(timer);
      window.clearTimeout(stillTimer);
    };
  }, [motion, playId, isWaiting, isStillOnly]);

  const isShown = layers.some((layer) => layer.playId === playId && layer.phase !== 'loading');
  useEffect(() => {
    if (isShown && !isStillOnly) loadMotion(nextMotion).catch(() => undefined);
  }, [isShown, isStillOnly, nextMotion]);

  const finishLoad = ({ id, playId: loadedId, src }: ILayer) => {
    if (src.startsWith('blob:')) URL.revokeObjectURL(src);
    hasShown.current = true;
    setLayers((shown) => reveal(shown, id, isStillOnly));
    if (loadedId === latest.current) onLoaded(loadedId);
  };

  return layers.map((layer) => (
    <img
      key={layer.id}
      src={layer.src}
      alt=""
      draggable={false}
      data-phase={layer.phase}
      data-wide={WIDE_MOTIONS.includes(layer.motion) || undefined}
      onLoad={() => finishLoad(layer)}
      // 그림이 없어도 말풍선은 계속 넘어가게 한다.
      onError={() => finishLoad(layer)}
      onAnimationEnd={() => layer.phase === 'crouch' && setLayers((shown) => shown.filter(({ id }) => id !== layer.id))}
    />
  ));
}

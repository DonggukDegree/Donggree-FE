/**
 * [새 홈] 캐릭터 모션 그림
 * 새 모션을 다 받은 뒤 이전 그림 위에 겹쳐 바꾼다. 받기 전에는 이전 그림이, 처음에는 정지 그림이 보인다.
 * 움직임 줄이기를 켜면 정지 그림만 쓴다.
 */
import { useEffect, useRef, useState } from 'react';

import { type TMotion, WIDE_MOTIONS } from '@/constants/characterMotions';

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

interface ILayer {
  id: number;
  motion: TMotion;
  src: string;
}

interface ICharacterMotionProps {
  motion: TMotion;
  playId: number;
  onLoaded: (playId: number) => void;
}

export default function CharacterMotion({ motion, playId, onLoaded }: ICharacterMotionProps) {
  const [isStill] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [layers, setLayers] = useState<ILayer[]>(() => [{ id: -1, motion, src: getStill(motion) }]);
  const latest = useRef(playId);

  useEffect(() => {
    latest.current = playId;
    let isCanceled = false;
    const show = (src: string) => {
      if (isCanceled) return;
      setLayers((shown) => [...(isStill ? [] : shown.slice(-1)), { id: playId, motion, src }]);
    };
    if (isStill) show(getStill(motion));
    else {
      // 같은 주소의 움직이는 그림은 브라우저가 이어서 재생하므로, 처음부터 재생하도록 매번 새 주소를 만든다.
      loadMotion(motion)
        .then((file) => {
          if (!isCanceled) show(URL.createObjectURL(file));
        })
        .catch(() => show(getStill(motion)));
    }
    return () => {
      isCanceled = true;
    };
  }, [motion, playId, isStill]);

  const finishLoad = ({ id, src }: ILayer) => {
    if (src.startsWith('blob:')) URL.revokeObjectURL(src);
    if (id === latest.current) onLoaded(id);
  };

  return layers.map((layer) => (
    <img
      key={layer.id}
      src={layer.src}
      alt=""
      draggable={false}
      data-wide={WIDE_MOTIONS.includes(layer.motion) || undefined}
      onLoad={() => finishLoad(layer)}
      // 그림이 없어도 말풍선은 계속 넘어가게 한다.
      onError={() => finishLoad(layer)}
      onAnimationEnd={() => setLayers((shown) => shown.filter(({ id }) => id >= layer.id))}
    />
  ));
}

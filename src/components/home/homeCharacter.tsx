/**
 * [새 홈] 캐릭터와 말풍선
 * 누르면 다음 말을 하고 움직인다. 그림 주소(VITE_HOME_CHARACTER_URL)가 없으면 말풍선만 보인다.
 */
import { type CSSProperties, useEffect, useRef, useState } from 'react';

import { trackOncePerVisit } from '@/utils/analytics/analytics';
import type { TCharacterStage, TDayTime } from '@/utils/home/homeCharacter';

const IMAGE_BASE = import.meta.env.VITE_HOME_CHARACTER_URL;
// 그림 위아래의 투명 여백(그림 폭 기준). 말풍선은 머리 바로 위, 카드는 발 바로 아래에 오게 한다.
const IMAGE_TOP: Record<TCharacterStage, number> = { 1: 0.317, 2: 0.271, 3: 0.227, 4: 0.15 };
const IMAGE_BOTTOM = 0.819;
const MOTIONS = ['hop', 'sway', 'squish'] as const;
const MOTION_MS = 1300;

interface IHomeCharacterProps {
  stage: TCharacterStage;
  time: TDayTime;
  lines: string[];
}

export default function HomeCharacter({ stage, time, lines }: IHomeCharacterProps) {
  const [touches, setTouches] = useState(0);
  const [isMoving, setIsMoving] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const line = lines[touches % lines.length] ?? '';
  const isNight = time === 'night';
  const face = isNight ? 'smile' : isMoving ? (touches % 3 === 1 ? 'smile' : 'spark') : 'front';

  const touch = () => {
    trackOncePerVisit('home_character_touch');
    setTouches((count) => count + 1);
    setIsMoving(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setIsMoving(false), MOTION_MS);
  };

  return (
    <button
      type="button"
      onClick={touch}
      className="member-character"
      style={{ '--image-top': IMAGE_TOP[stage], '--image-bottom': IMAGE_BOTTOM } as CSSProperties}
    >
      <span className="sr-only">캐릭터 쓰다듬기. </span>
      <span key={`${touches}-${line}`} className="member-bubble" aria-live="polite">
        <span className="sr-only">{line}</span>
        <span aria-hidden="true">
          {Array.from(line, (letter, index) => (
            <i key={`letter-${index}`} style={{ animationDelay: `${index * 38}ms` }}>
              {letter}
            </i>
          ))}
        </span>
        <svg viewBox="0 0 34 19" aria-hidden="true">
          <path d="M2 0C11 1 13 8 16 17c.5 2 2.5 2 3 0C21 8 24 1 32 0z" />
        </svg>
      </span>
      {IMAGE_BASE && (
        <span className="member-character-frame" data-motion={isMoving ? MOTIONS[touches % MOTIONS.length] : undefined}>
          <img src={`${IMAGE_BASE}/${stage}-${face}.webp`} alt="" draggable={false} />
          {isNight && <span aria-hidden="true">z z</span>}
        </span>
      )}
    </button>
  );
}

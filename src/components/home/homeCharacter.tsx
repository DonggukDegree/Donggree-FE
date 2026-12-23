/**
 * [새 홈] 캐릭터와 말풍선
 * 시간대, 날씨, 학사일정에 맞는 장면을 이어서 보여주고 누르면 반응한다. 그림 주소(VITE_HOME_CHARACTER_URL)가 없으면 말풍선만 보인다.
 */
import { useEffect, useRef, useState } from 'react';

import CharacterMotion from '@/components/home/characterMotion';
import { MYSTERY_LINE, REACTION_LINES, SCENE_LINES, TRANSCRIPT_LINE } from '@/constants/characterLines';
import useCharacterPlayer from '@/hooks/home/useCharacterPlayer';
import { trackOncePerVisit } from '@/utils/analytics/analytics';
import type { ICharacterPlan, TPlanScene } from '@/utils/home/characterPlan';

const HAS_IMAGE = Boolean(import.meta.env.VITE_HOME_CHARACTER_URL);

interface IHomeCharacterProps {
  plan: ICharacterPlan;
  month: number;
  isReady: boolean;
  needsTranscript: boolean;
  hasOpenMystery: boolean;
  onMysterySeen: () => void;
}

const getSceneLine = (scene: TPlanScene | null) =>
  !scene || scene === 'idle' ? REACTION_LINES.hello : scene === 'wake' ? REACTION_LINES.wake : SCENE_LINES[scene];

export default function HomeCharacter({
  plan,
  month,
  isReady,
  needsTranscript,
  hasOpenMystery,
  onMysterySeen,
}: IHomeCharacterProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isActive, setIsActive] = useState(true);
  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;
    let isOnScreen = true;
    const update = () => setIsActive(isOnScreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      isOnScreen = entry?.isIntersecting ?? true;
      update();
    });
    observer.observe(button);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  const { step, reaction, playId, motion, nextMotion, isWaiting, touch, onLoaded } = useCharacterPlayer({
    plan,
    month,
    isReady,
    isActive,
    hasImage: HAS_IMAGE,
  });

  const isIdeaShown = step.scene === 'idea';
  useEffect(() => {
    if (isIdeaShown) onMysterySeen();
  }, [isIdeaShown, onMysterySeen]);

  // 숨 고르는 동안에는 할 일을 알려 주고, 알릴 것이 없으면 방금 하던 말을 그대로 둔다.
  const notice = needsTranscript ? TRANSCRIPT_LINE : hasOpenMystery ? MYSTERY_LINE : null;
  const line = reaction
    ? REACTION_LINES[reaction]
    : step.kind === 'hello'
      ? REACTION_LINES.hello
      : (step.kind === 'rest' && notice) || getSceneLine(step.scene);

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => {
        trackOncePerVisit('home_character_touch');
        touch();
      }}
      className="member-character"
      data-motion={motion}
    >
      <span className="sr-only">캐릭터 쓰다듬기. </span>
      {/* 저절로 바뀌는 말은 읽어 주지 않고, 눌렀을 때의 대답만 읽는다. */}
      <span key={line} className="member-bubble" aria-live={reaction ? 'polite' : 'off'}>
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
      {HAS_IMAGE && (
        <span className="member-character-frame">
          <CharacterMotion
            motion={motion}
            nextMotion={nextMotion}
            isWaiting={isWaiting}
            playId={playId}
            onLoaded={onLoaded}
          />
        </span>
      )}
    </button>
  );
}

/**
 * [새 홈] 오늘의 학식
 * 식당이 3초마다 옆으로 넘어간다. 식당을 직접 고르거나 밀면 읽을 수 있게 10초 머문 뒤 다시 넘어가고, 키보드로 고르는 동안에는 멈춘다.
 * 넘어갈 때 아래 카드가 움직이지 않도록 가장 긴 식단에 높이를 맞추고, 긴 메뉴는 줄인다. 누르면 학교 식단 화면을 연다.
 */
import { useEffect, useRef, useState } from 'react';

import useAutoRotate from '@/hooks/club/useAutoRotate';
import type { TCafeteria } from '@/types/campus/TCampus';
import { trackEvent } from '@/utils/analytics/analytics';

const ROTATE_MS = 3000;
const CHOSEN_HOLD_MS = 10_000;
const SWIPE_THRESHOLD = 40;
const SINGLE_MEAL_LIMIT = 8; // 끼니가 하나면 메뉴를 두 줄로 나눠 적는다.

function CafeteriaMenu({ meals }: Pick<TCafeteria, 'meals'>) {
  if (!meals) return <span className="member-card-main m-auto text-primary-90">이번 주 식단표 보기</span>;
  if (meals.length === 0) return <span className="member-card-main m-auto">오늘은 쉬어요</span>;
  return meals.map(({ time, corner, price, menus }) => (
    <span key={`${time}-${corner}`} className="block">
      <span className="flex justify-between gap-2 text-[14px] leading-5 font-medium">
        {[time, corner].filter(Boolean).join(' ')}
        <span>{price}</span>
      </span>
      {meals.length === 1 ? (
        <span className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[14px] leading-5.5">
          {menus.slice(0, SINGLE_MEAL_LIMIT).map((menu) => (
            <span key={menu} className="truncate">
              {menu}
            </span>
          ))}
        </span>
      ) : (
        <span className={`text-[13px] leading-4.5 ${meals.length > 2 ? 'line-clamp-1' : 'line-clamp-2'}`}>
          {menus.join(', ')}
        </span>
      )}
    </span>
  ));
}

export default function MealCard({ cafeterias }: { cafeterias: TCafeteria[] }) {
  const [isFocused, setIsFocused] = useState(false);
  const [chosenCount, setChosenCount] = useState(0); // 직접 고른 횟수. 다시 고르면 머무는 시간을 새로 잰다.
  const hasMenu = cafeterias.some(({ meals }) => meals && meals.length > 0);
  const { index, go } = useAutoRotate(cafeterias.length, ROTATE_MS, isFocused || chosenCount > 0 || !hasMenu);
  const touchStartX = useRef<number | null>(null);
  useEffect(() => {
    if (chosenCount === 0) return;
    const timer = window.setTimeout(() => setChosenCount(0), CHOSEN_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [chosenCount]);
  if (cafeterias.length === 0) return null;

  const choose = (next: number) => {
    trackEvent('home_card_click', { home_card: 'meal' });
    setChosenCount((count) => count + 1);
    go(next);
  };

  return (
    <section
      className="surface member-card is-wide"
      onFocus={(event) => event.target.matches(':focus-visible') && setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
    >
      <h2>오늘의 학식</h2>
      <div role="group" aria-label="식당 선택" className="mt-1.5 flex rounded-[14px] bg-coolgray-10 p-1">
        {cafeterias.map(({ id, name }, order) => (
          <button
            key={id}
            type="button"
            aria-pressed={order === index}
            onClick={() => choose(order)}
            className="min-h-9 flex-1 cursor-pointer rounded-[11px] text-[13px] font-medium whitespace-nowrap text-coolgray-60 transition-colors aria-pressed:bg-white aria-pressed:text-primary-90 aria-pressed:shadow-sm"
          >
            {name}
          </button>
        ))}
      </div>
      <div
        className="mt-3 touch-pan-y overflow-hidden"
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const distance = (event.changedTouches[0]?.clientX ?? 0) - (touchStartX.current ?? 0);
          if (touchStartX.current === null || Math.abs(distance) < SWIPE_THRESHOLD) return;
          choose(distance < 0 ? index + 1 : index - 1);
        }}
      >
        <ul
          className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {cafeterias.map(({ id, name, sourceUrl, meals }, order) => (
            <li key={id} aria-hidden={order !== index} className="w-full shrink-0">
              <a
                href={sourceUrl}
                target="_blank"
                rel="noreferrer"
                draggable={false}
                tabIndex={order === index ? 0 : -1}
                aria-label={meals?.length ? undefined : `${name} 식단 화면 열기`}
                onClick={() => trackEvent('home_card_click', { home_card: 'meal' })}
                className="flex h-full flex-col gap-2"
              >
                <CafeteriaMenu meals={meals} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

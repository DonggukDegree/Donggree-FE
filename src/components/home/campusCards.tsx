/** [새 홈] 날씨, 열람실, 학식, 학사일정 카드. 서버가 받지 못한 정보의 카드는 숨긴다. */
import { useState } from 'react';

import { DdayBody } from '@/components/home/memberHomeCards';
import type { TAcademicEvent, TCafeteria, TReadingRoom, TWeather } from '@/types/campus/TCampus';
import { trackEvent } from '@/utils/analytics/analytics';
import { getDefaultCafeteria, getOutfit, getSkyText } from '@/utils/home/campus';
import { getDdayBadge, toDateKey } from '@/utils/home/semesterDday';

// 학교가 있는 서울 중구 필동
const WEATHER_URL = 'https://weather.naver.com/today/09140570';
const SCHEDULE_URL = 'https://www.dongguk.edu/schedule/detail?schedule_info_seq=22';

/** 개강 디데이 옆에 놓이고, 디데이가 없으면 한 줄을 다 쓴다. */
export function WeatherCard({ weather, isWide }: { weather: TWeather; isWide: boolean }) {
  return (
    <section className={`surface member-card ${isWide ? 'is-wide' : 'is-long'}`}>
      <h2 className="sr-only">오늘 날씨</h2>
      {/* 카드 전체를 누를 수 있게 덮고, 출처 링크만 그 위에 둔다. */}
      <a
        href={WEATHER_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="네이버 날씨에서 자세히 보기"
        onClick={() => trackEvent('home_card_click', { home_card: 'weather' })}
        className="absolute inset-0 rounded-[inherit]"
      />
      <div className="flex flex-1 items-center gap-4">
        <div className="shrink-0">
          <p className="text-[30px] leading-8 font-medium tracking-tight">{weather.temperature}°</p>
          <p className="member-card-sub mt-1">
            {weather.lowest}° / {weather.highest}°
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-primary-90">추천 코디</p>
          <p className="member-card-main">{getOutfit(weather)}</p>
          <p className="member-card-sub">{getSkyText(weather)}</p>
        </div>
      </div>
      {/* 출처 표시는 Open-Meteo 이용 조건(CC BY 4.0)이다. */}
      <a
        href="https://open-meteo.com/"
        target="_blank"
        rel="noreferrer"
        className="absolute top-2 right-3 z-10 p-1 text-[10px] text-coolgray-60"
      >
        Open-Meteo
      </a>
    </section>
  );
}

/** 법학도서관은 정사각형에 층마다 크게, 중앙도서관은 옆에 작게 보여 준다. 중앙도서관 아래 빈칸은 다음 카드가 채운다. */
export function ReadingRoomCards({ rooms, isCentralTall }: { rooms: TReadingRoom[]; isCentralTall: boolean }) {
  const lawRooms = rooms.filter(({ library }) => library === 'LAW');
  const centralRooms = rooms.filter(({ library }) => library === 'CENTRAL');
  return (
    <>
      <section className={`surface member-card ${isCentralTall ? 'is-square' : ''}`}>
        <h2>중앙도서관</h2>
        <ul className="my-auto text-[13px] leading-5">
          {centralRooms.map(({ name, available }) => (
            <li key={name} className="flex justify-between gap-1 whitespace-nowrap">
              {name}
              <span className="font-medium tabular-nums">{available}석 남음</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="surface member-card is-square">
        <h2>법학도서관</h2>
        <ul className="flex flex-1 flex-col justify-evenly">
          {lawRooms.map(({ name, floor, available }) => (
            <li key={name} className="flex items-baseline justify-between">
              <span className="text-[14px] font-medium">{floor}층</span>
              <span>
                <span className="text-[24px] leading-8 font-semibold tracking-tight tabular-nums">{available}</span>
                <span className="ml-0.5 text-[13px]">석 남음</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function CafeteriaMenu({ cafeteria }: { cafeteria: TCafeteria }) {
  if (!cafeteria.meals) {
    return (
      <a
        href={cafeteria.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="member-card-main flex min-h-11 items-center text-primary-90"
      >
        이번 주 식단표 보기
      </a>
    );
  }
  if (cafeteria.meals.length === 0) return <p className="member-card-main flex min-h-11 items-center">오늘은 쉬어요</p>;
  return (
    <ul className="flex flex-col gap-2">
      {cafeteria.meals.map(({ time, corner, price, menus }) => (
        <li key={`${time}-${corner}`}>
          <p className="member-card-main">{[time, corner, price].filter(Boolean).join(' ')}</p>
          <p className="text-[14px] leading-5.5 text-coolgray-90">{menus.join(', ')}</p>
        </li>
      ))}
    </ul>
  );
}

export function MealCard({ cafeterias }: { cafeterias: TCafeteria[] }) {
  const [selectedId, setSelectedId] = useState<TCafeteria['id'] | null>(null);
  const selected = cafeterias.find(({ id }) => id === selectedId) ?? getDefaultCafeteria(cafeterias);
  if (!selected) return null;
  return (
    <section className="surface member-card is-wide">
      <h2>오늘의 학식</h2>
      <div role="group" aria-label="식당 선택" className="mt-1.5 mb-2 grid grid-cols-4 gap-1.5">
        {cafeterias.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === selected.id}
            onClick={() => {
              trackEvent('home_card_click', { home_card: 'meal' });
              setSelectedId(id);
            }}
            className="min-h-10 cursor-pointer rounded-xl bg-coolgray-90/6 text-[13px] font-medium whitespace-nowrap text-coolgray-90 aria-pressed:bg-primary-60 aria-pressed:text-white"
          >
            {name}
          </button>
        ))}
      </div>
      <CafeteriaMenu cafeteria={selected} />
    </section>
  );
}

export function AcademicEventCard({ event, now }: { event: TAcademicEvent; now: Date }) {
  return (
    <a
      href={SCHEDULE_URL}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackEvent('home_card_click', { home_card: 'schedule' })}
      className="surface member-card"
    >
      <DdayBody title="학사일정" name={event.title} badge={getDdayBadge(toDateKey(now), event.startsOn)} />
    </a>
  );
}

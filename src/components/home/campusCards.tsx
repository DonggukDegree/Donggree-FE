/** [새 홈] 날씨, 열람실, 학식, 학사일정 카드. 서버가 받지 못한 정보의 카드는 숨긴다. */
import { useState } from 'react';

import { DdayBody } from '@/components/home/memberHomeCards';
import type { TAcademicEvent, TCafeteria, TCampusToday, TReadingRoom, TWeather } from '@/types/campus/TCampus';
import { trackEvent } from '@/utils/analytics/analytics';
import { getDefaultCafeteria, getWeatherTip } from '@/utils/home/campus';
import { getDdayBadge, toDateKey } from '@/utils/home/semesterDday';

const LIBRARIES = [
  { id: 'CENTRAL', name: '중앙도서관' },
  { id: 'LAW', name: '법학도서관' },
] as const;

function WeatherCard({ weather }: { weather: TWeather }) {
  return (
    <section className="surface member-card is-wide">
      {/* 출처 표시는 Open-Meteo 이용 조건(CC BY 4.0)이다. */}
      <h2>
        오늘 날씨
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="text-[11px]">
          Open-Meteo
        </a>
      </h2>
      <div className="flex items-center justify-between gap-3">
        <span className="member-card-big">{weather.temperature}°</span>
        <span className="member-card-sub text-right">
          최고 {weather.highest}° 최저 {weather.lowest}°
          <br />
          {getWeatherTip(weather)}
        </span>
      </div>
    </section>
  );
}

/** 층은 법학도서관에만 붙인다. 중앙도서관은 IF Zone처럼 이름으로 찾는다. */
function ReadingRoomCard({ rooms }: { rooms: TReadingRoom[] }) {
  return (
    <section className="surface member-card is-wide">
      <h2>열람실 빈자리</h2>
      <div className="grid grid-cols-2 gap-5">
        {LIBRARIES.map(({ id, name }) => {
          const libraryRooms = rooms.filter(({ library }) => library === id);
          if (libraryRooms.length === 0) return null;
          return (
            <div key={id}>
              <h3 className="member-card-main">{name}</h3>
              <ul className="mt-1.5 flex flex-col gap-1 text-[14px] text-coolgray-90">
                {libraryRooms.map((room) => (
                  <li key={room.name} className="flex justify-between gap-2">
                    <span>{id === 'LAW' ? `${room.floor}층` : room.name}</span>
                    <span className="font-semibold tabular-nums">{room.available}석</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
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
    <ul className="flex flex-col gap-3">
      {cafeteria.meals.map(({ time, corner, price, menus }) => (
        <li key={`${time}-${corner}`}>
          <p className="member-card-main">{[time, corner, price].filter(Boolean).join(' ')}</p>
          <p className="text-[14px] leading-5.5 text-coolgray-90">{menus.join(', ')}</p>
        </li>
      ))}
    </ul>
  );
}

function MealCard({ cafeterias }: { cafeterias: TCafeteria[] }) {
  const [selectedId, setSelectedId] = useState<TCafeteria['id'] | null>(null);
  const selected = cafeterias.find(({ id }) => id === selectedId) ?? getDefaultCafeteria(cafeterias);
  if (!selected) return null;
  return (
    <section className="surface member-card is-wide">
      <h2>오늘의 학식</h2>
      <div role="group" aria-label="식당 선택" className="mb-3 grid grid-cols-4 gap-1.5">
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

export function CampusCards({ campus }: { campus: TCampusToday }) {
  const { weather, readingRooms, cafeterias } = campus;
  return (
    <>
      {weather && <WeatherCard weather={weather} />}
      {readingRooms.length > 0 && <ReadingRoomCard rooms={readingRooms} />}
      <MealCard cafeterias={cafeterias} />
    </>
  );
}

/** 마감이 가까운 동아리 카드와 한 줄에 놓이고, 동아리가 없으면 한 줄을 다 쓴다. */
export function AcademicEventCard({ event, now, isWide }: { event: TAcademicEvent; now: Date; isWide: boolean }) {
  return (
    <section className={`surface member-card ${isWide ? 'is-wide' : ''}`}>
      <h2>다가오는 학사일정</h2>
      <DdayBody name={event.title} badge={getDdayBadge(toDateKey(now), event.startsOn)} isWide={isWide} />
    </section>
  );
}

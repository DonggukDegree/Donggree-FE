/** [새 홈] 날씨, 열람실, 학사일정 카드. 누르면 네이버 날씨, 도서관, 학교 화면을 새 창으로 연다. */
import type { ReactNode } from 'react';

import { DdayBody, type TCardSize } from '@/components/home/memberHomeCards';
import SkyIcon from '@/components/home/skyIcon';
import type { THomeCard } from '@/constants/analytics';
import type { TAcademicEvent, TFineDust, TReadingRoom, TWeather } from '@/types/campus/TCampus';
import { trackEvent } from '@/utils/analytics/analytics';
import { getDustStatus, getOutfit, getSeatLevel, getSkyText } from '@/utils/home/campus';
import { getDdayBadge, toDateKey } from '@/utils/home/semesterDday';

// 학교가 있는 서울 중구 필동
const WEATHER_URL = 'https://weather.naver.com/today/09140570';
const SCHEDULE_URL = 'https://www.dongguk.edu/schedule/detail?schedule_info_seq=22';
const LIBRARY_URL = 'https://lib.dongguk.edu/';

function ExternalCard({
  href,
  card,
  size,
  children,
}: {
  href: string;
  card: THomeCard;
  size: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackEvent('home_card_click', { home_card: card })}
      className={`surface member-card ${size}`}
    >
      {children}
    </a>
  );
}

export function WeatherCard({
  weather,
  fineDust,
  isWide,
}: {
  weather: TWeather;
  fineDust: TFineDust | null;
  isWide: boolean;
}) {
  const dust = fineDust && getDustStatus(fineDust);
  return (
    <section className={`surface member-card ${isWide ? 'is-wide' : ''}`}>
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
      <div className="flex items-start justify-between">
        <p className="text-[36px] leading-10 font-medium tracking-tight">{weather.temperature}°</p>
        <SkyIcon sky={weather.sky} className="h-11 w-11" />
      </div>
      <p className="member-card-sub">
        {getSkyText(weather)} {/* Open-Meteo 이용 조건(CC BY 4.0)은 값 바로 옆에 출처 링크를 두게 한다. */}
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noreferrer"
          className="relative text-[10px] whitespace-nowrap text-coolgray-60"
        >
          Open-Meteo
        </a>
        <br />
        최고 {weather.highest}° 최저 {weather.lowest}°
        {dust && (
          <span className="block">
            미세먼지 <span className={`font-bold ${dust.isBad ? 'text-chip-red' : ''}`}>{dust.text}</span>{' '}
            <span className="text-[10px] text-coolgray-60">서울시</span>
          </span>
        )}
      </p>
      <p className="mt-auto pt-2">
        <span className="block text-[12px] font-medium text-primary-90">
          {dust?.isBad ? '마스크를 챙기세요' : '추천 코디'}
        </span>
        <span className="member-card-main">{getOutfit(weather)}</span>
      </p>
    </section>
  );
}

const SEAT_COLORS = {
  enough: 'from-[#8fabf5] to-[#b9ccfb]',
  few: 'from-[#f7bd4a] to-[#fbdc92]',
  scarce: 'from-[#ee7a6c] to-[#f8b0a6]',
};

/** 열람실마다 막대 하나. 남은 자리만큼 아래에서 차오르고, 줄어들수록 파랑, 노랑, 빨강으로 바뀐다. */
function SeatBars({ rooms }: { rooms: { label: string; available: number; total: number }[] }) {
  return (
    <ul className="mt-2 flex flex-1 justify-around gap-1.5 text-center">
      {rooms.map(({ label, available, total }) => (
        <li key={label} className="flex flex-col items-center">
          <span className="text-[18px] leading-6 font-bold tracking-tight tabular-nums">
            {available}
            <span className="sr-only">석 남음</span>
          </span>
          <span
            aria-hidden="true"
            className="relative my-1.5 block h-15 w-5.5 overflow-hidden rounded-full bg-chip-blue/10"
          >
            <span
              className={`absolute inset-x-0 bottom-0 min-h-2 rounded-full bg-linear-to-t ${SEAT_COLORS[getSeatLevel(available, total)]}`}
              style={{ height: `${total > 0 ? Math.min(100, (available / total) * 100) : 0}%` }}
            />
          </span>
          <span className="text-[11px] leading-4 whitespace-nowrap">{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** 법학도서관은 넓게, 중앙도서관은 좁게 나란히 둔다. 한쪽만 있으면 한 줄을 다 쓴다. */
export function ReadingRoomCards({ rooms }: { rooms: TReadingRoom[] }) {
  const central = rooms.filter(({ library }) => library === 'CENTRAL').map((room) => ({ ...room, label: room.name }));
  const law = rooms.filter(({ library }) => library === 'LAW').map((room) => ({ ...room, label: `${room.floor}층` }));
  return (
    <>
      {central.length > 0 && (
        <ExternalCard href={LIBRARY_URL} card="library" size={law.length > 0 ? 'is-small' : 'is-wide'}>
          <h2>중앙도서관</h2>
          <span className="member-card-sub">남은 자리</span>
          <SeatBars rooms={central} />
        </ExternalCard>
      )}
      {law.length > 0 && (
        <ExternalCard href={LIBRARY_URL} card="library" size={central.length > 0 ? 'is-large' : 'is-wide'}>
          <h2>법학도서관</h2>
          <span className="member-card-sub">남은 자리</span>
          <SeatBars rooms={law} />
        </ExternalCard>
      )}
    </>
  );
}

export function AcademicEventCard({ event, now, size }: { event: TAcademicEvent; now: Date; size: TCardSize }) {
  return (
    <ExternalCard href={SCHEDULE_URL} card="schedule" size={size}>
      <DdayBody title="학사일정" name={event.title} badge={getDdayBadge(toDateKey(now), event.startsOn)} />
    </ExternalCard>
  );
}

import type { TCommonResponse } from '@/types/common';

export type TWeather = {
  temperature: number;
  highest: number;
  lowest: number;
  sky: 'CLEAR' | 'CLOUDY' | 'FOG' | 'RAIN' | 'SNOW' | 'THUNDER'; // 지금 날씨
  rain: { startHour: number; snow: boolean } | null; // 지금부터 자정 사이에 처음 오는 비나 눈
  maxGust: number; // 지금부터 자정 사이의 최대 순간풍속(m/s)
};

export type TFineDust = {
  pm10: number | null; // 미세먼지(㎍/㎥)
  pm25: number | null; // 초미세먼지(㎍/㎥)
  grade: 'GOOD' | 'NORMAL' | 'BAD' | 'VERY_BAD';
};

export type TReadingRoom = {
  library: 'CENTRAL' | 'LAW'; // 중앙도서관, 법학도서관
  name: string;
  floor: number;
  available: number;
  total: number;
};

export type TMeal = {
  time: string; // 중식, 석식
  corner: string; // 없으면 빈 문자열
  price: string; // 메뉴마다 가격이 다르면 빈 문자열
  menus: string[];
};

export type TCafeteria = {
  id: 'SANGNOK_3' | 'SANGNOK_1' | 'DFLEX' | 'NAMSAN';
  name: string;
  sourceUrl: string; // 학교가 식단을 올리는 화면
  meals: TMeal[] | null; // 쉬는 날은 빈 목록, 식단을 알 수 없으면 null
};

export type TAcademicEvent = { title: string; startsOn: string; endsOn: string }; // YYYY-MM-DD

export type TCampusToday = {
  weather: TWeather | null;
  fineDust: TFineDust | null; // 서버에 인증키가 없거나 받지 못하면 null
  readingRooms: TReadingRoom[];
  cafeterias: TCafeteria[];
  events: TAcademicEvent[];
};

// GET /api/campus/today
export type TCampusTodayResponse = TCommonResponse<TCampusToday>;

import type { TCommonResponse } from '@/types/common';

export type TWeather = {
  temperature: number;
  highest: number;
  lowest: number;
  rainChance: number; // 강수 확률(%)
  sky: 'CLEAR' | 'CLOUDY' | 'FOG' | 'RAIN' | 'SNOW' | 'THUNDER';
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
  readingRooms: TReadingRoom[];
  cafeterias: TCafeteria[];
  events: TAcademicEvent[];
};

// GET /api/campus/today
export type TCampusTodayResponse = TCommonResponse<TCampusToday>;

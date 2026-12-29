/** [동아리] 모집 상태·필터와 입력 검증 검사 */
import { describe, expect, it } from 'vitest';

import type { TClubRecruitment, TClubSummary } from '@/types/club/TClub';
import {
  canWriteClub,
  EMPTY_CLUB_FILTERS,
  filterClubs,
  getRecruitmentBadge,
  getRecruitmentStatus,
  getRecruitmentStatusLabel,
  getRecruitmentTone,
  isValidContact,
  isValidHttpsUrl,
  showsClubWriteActions,
} from '@/utils/club/club';

const NOW = new Date('2026-03-10T12:00:00+09:00');

const recruitment = (overrides: Partial<TClubRecruitment> = {}): TClubRecruitment => ({
  id: 1,
  generation: 12,
  alwaysOpen: false,
  startsAt: '2026-03-01T00:00:00+09:00',
  endsAt: '2026-03-15T18:00:00+09:00',
  closedEarly: false,
  links: [],
  notice: null,
  ...overrides,
});

const club = (overrides: Partial<TClubSummary>): TClubSummary => ({
  id: 1,
  name: '동아리',
  affiliation: 'CENTRAL',
  fields: ['PERFORMANCE'],
  registration: 'OFFICIAL',
  activityConfirmed: true,
  imageUrls: [],
  totalMemberCount: null,
  foundedDate: null,
  recruitment: null,
  ...overrides,
});

describe('getRecruitmentStatus', () => {
  it('모집 건이 없으면 모집 전', () => {
    expect(getRecruitmentStatus(null, NOW)).toBe('BEFORE');
  });

  it('시작 포함·마감 제외로 계산한다', () => {
    const value = recruitment({ startsAt: '2026-03-10T12:00:00+09:00', endsAt: '2026-03-10T13:00:00+09:00' });
    expect(getRecruitmentStatus(value, NOW)).toBe('OPEN');
    expect(getRecruitmentStatus(value, new Date('2026-03-10T11:59:00+09:00'))).toBe('BEFORE');
    expect(getRecruitmentStatus(value, new Date('2026-03-10T13:00:00+09:00'))).toBe('CLOSED');
  });

  it('조기 마감은 기간·상시모집보다 우선한다', () => {
    expect(getRecruitmentStatus(recruitment({ closedEarly: true }), NOW)).toBe('CLOSED');
    expect(getRecruitmentStatus(recruitment({ alwaysOpen: true, closedEarly: true }), NOW)).toBe('CLOSED');
  });

  it('상시모집은 기간 없이 모집 중이며 라벨에 상시모집을 붙인다', () => {
    const value = recruitment({ alwaysOpen: true, startsAt: null, endsAt: null });
    expect(getRecruitmentStatus(value, NOW)).toBe('OPEN');
    expect(getRecruitmentStatusLabel(value, NOW)).toBe('현재 모집 중🏃 상시모집');
    expect(getRecruitmentBadge(value, NOW)).toBe('상시모집');
  });
});

describe('getRecruitmentBadge', () => {
  it('마감까지 남은 날짜를 D-n으로, 당일은 D-DAY로 표시한다', () => {
    expect(getRecruitmentBadge(recruitment(), NOW)).toBe('마감 D-5');
    expect(getRecruitmentBadge(recruitment({ endsAt: '2026-03-10T23:00:00+09:00' }), NOW)).toBe('마감 D-DAY');
  });
});

describe('filterClubs', () => {
  const clubs = [
    club({ id: 1, affiliation: 'CENTRAL', fields: ['PERFORMANCE', 'VOLUNTEER'], recruitment: recruitment() }),
    club({ id: 2, affiliation: 'UNION', fields: ['VOLUNTEER'] }),
    club({ id: 3, affiliation: 'CENTRAL', fields: ['ACADEMIC'] }),
  ];
  const ids = (list: TClubSummary[]) => list.map(({ id }) => id);

  it('필터를 고르지 않으면 전체', () => {
    expect(ids(filterClubs(clubs, EMPTY_CLUB_FILTERS, NOW))).toEqual([1, 2, 3]);
  });

  it('같은 필터 안에서는 하나라도 해당하면 통과한다', () => {
    expect(ids(filterClubs(clubs, { ...EMPTY_CLUB_FILTERS, fields: ['PERFORMANCE', 'ACADEMIC'] }, NOW))).toEqual([
      1, 3,
    ]);
  });

  it('필터 종류끼리는 교집합이다', () => {
    const filters = { affiliations: ['CENTRAL' as const], fields: ['VOLUNTEER' as const], recruitmentStatuses: [] };
    expect(ids(filterClubs(clubs, filters, NOW))).toEqual([1]);
    expect(ids(filterClubs(clubs, { ...filters, recruitmentStatuses: ['BEFORE'] }, NOW))).toEqual([]);
  });
});

describe('getRecruitmentStatusLabel', () => {
  it('상태별 안내 문장', () => {
    expect(getRecruitmentStatusLabel(recruitment(), NOW)).toBe('현재 모집 중🏃 마감 D-5');
    expect(getRecruitmentStatusLabel(recruitment({ closedEarly: true }), NOW)).toBe('모집이 마감되었어요.');
    expect(getRecruitmentStatusLabel(null, NOW)).toBe('모집 전이에요.');
  });
});

describe('getRecruitmentTone', () => {
  it('상시모집은 모집 중과 색을 따로 쓴다', () => {
    expect(getRecruitmentTone(recruitment({ alwaysOpen: true, startsAt: null, endsAt: null }), NOW)).toBe('ALWAYS');
    expect(getRecruitmentTone(recruitment(), NOW)).toBe('OPEN');
    expect(getRecruitmentTone(null, NOW)).toBe('BEFORE');
    expect(getRecruitmentTone(recruitment({ closedEarly: true }), NOW)).toBe('CLOSED');
  });
});

describe('입력 검증', () => {
  it('지원 링크는 https만 허용한다', () => {
    expect(isValidHttpsUrl('https://forms.gle/abc')).toBe(true);
    expect(isValidHttpsUrl('http://forms.gle/abc')).toBe(false);
    expect(isValidHttpsUrl('javascript:alert(1)')).toBe(false);
    expect(isValidHttpsUrl('forms.gle/abc')).toBe(false);
  });

  it('연락처는 이메일 또는 전화번호', () => {
    expect(isValidContact('club@dgu.ac.kr')).toBe(true);
    expect(isValidContact('010-1234-5678')).toBe(true);
    expect(isValidContact('01012345678')).toBe(true);
    expect(isValidContact('카톡 아이디')).toBe(false);
  });
});

describe('동아리 쓰기 권한', () => {
  const member = (memberType: 'STUDENT' | 'STAFF' | 'EXTERNAL' | 'SUPER_ADMIN', verified: boolean) => ({
    memberType,
    identityVerified: verified,
    schoolEmailVerified: false,
  });

  it('인증한 동국대 학생(최고 관리자 포함)만 쓸 수 있고, 교직원·외부인은 인증 표시가 있어도 불가', () => {
    expect(canWriteClub(member('STUDENT', true))).toBe(true);
    expect(canWriteClub(member('SUPER_ADMIN', true))).toBe(true);
    expect(canWriteClub(member('STUDENT', false))).toBe(false);
    expect(canWriteClub(member('STAFF', true))).toBe(false);
    expect(canWriteClub(member('EXTERNAL', true))).toBe(false);
    expect(canWriteClub(undefined)).toBe(false);
  });

  it('쓰기 버튼은 교직원에게만 숨기고 비회원·외부인·학생에게는 보임', () => {
    expect(showsClubWriteActions({ memberType: 'STAFF' })).toBe(false);
    expect(showsClubWriteActions({ memberType: 'EXTERNAL' })).toBe(true);
    expect(showsClubWriteActions({ memberType: 'STUDENT' })).toBe(true);
    expect(showsClubWriteActions(undefined)).toBe(true);
  });
});

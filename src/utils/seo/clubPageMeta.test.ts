/** [동아리 > SEO] 동아리 주소 제목·설명·구조화 데이터(운영진 정보 미포함) */
import { describe, expect, it } from 'vitest';

import type { TClubDetail } from '@/types/club/TClub';
import { buildClubDescription, buildClubJsonLd, buildClubPageMeta, buildClubTitle } from '@/utils/seo/clubPageMeta';

const club = {
  id: 7,
  name: '동국 밴드부',
  affiliation: 'CENTRAL',
  fields: ['PERFORMANCE'],
  registration: 'OFFICIAL',
  activityConfirmed: true,
  totalMemberCount: 40,
  foundedDate: '2001-03-01',
  recruitment: null,
  description: '교내 대표\n밴드 동아리예요.',
  generation: null,
  activityStartDate: null,
  activityEndDate: null,
  roomLocation: '학생회관 301호',
  generationMemberCount: null,
  images: [
    { id: 1, url: '/api/clubs/images/a.webp' },
    { id: 2, url: 'https://img.donggree.site/b.webp' },
  ],
  representativeImageId: 2,
  previousRecruitment: null,
  officers: [{ role: '회장', department: '컴퓨터공학과', name: '김동글' }],
  links: [
    { label: '인스타그램', url: 'https://instagram.com/band' },
    { label: '옛 주소', url: 'http://old.example.com' },
  ],
  canEditDirectly: false,
  firstRegistrationRewardAvailable: false,
  favoriteCount: 0,
  updatedAt: '2026-12-01T09:00:00',
} as unknown as TClubDetail;

describe('동아리 주소 검색 정보', () => {
  it('제목은 "동아리명 - 소속 동국대 안전한 동아리 모집 | 동그리"', () => {
    expect(buildClubTitle(club)).toBe('동국 밴드부 - 교내 중앙동아리 동국대 안전한 동아리 모집 | 동그리');
  });

  it('설명은 고정 문장 뒤에 소개를 한 줄로 줄이고 155자 이내', () => {
    expect(buildClubDescription(club)).toBe('동국대생이 검증한 안전한 동아리 쇼핑. 교내 대표 밴드 동아리예요.');
    expect(buildClubDescription({ ...club, description: '가'.repeat(300) }).length).toBeLessThanOrEqual(155);
  });

  it('구조화 데이터는 대표 사진·https 링크만 쓰고 운영진 정보는 넣지 않음', () => {
    const jsonLd = buildClubJsonLd(club);
    expect(jsonLd).toMatchObject({
      '@type': 'Organization',
      'url': 'https://donggree.site/clubs/7',
      'image': 'https://img.donggree.site/b.webp',
      'foundingDate': '2001-03-01',
      'sameAs': ['https://instagram.com/band'],
    });
    expect(JSON.stringify(buildClubPageMeta(club))).not.toContain('김동글');
  });

  it('서버 상대 사진 주소는 사이트 절대 주소로 바꿈', () => {
    expect(buildClubJsonLd({ ...club, representativeImageId: 1 }).image).toBe(
      'https://donggree.site/api/clubs/images/a.webp',
    );
  });
});

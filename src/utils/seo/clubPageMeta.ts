/**
 * [동아리 > SEO] 동아리 주소(/clubs/{id})의 제목·설명·구조화 데이터
 * 동아리 상세 응답만으로 만든다. 운영진 이름·학과는 비로그인 응답에 없고, 여기서도 쓰지 않는다.
 */
import { CLUB_AFFILIATION_LABELS } from '@/constants/club';
import {
  getCanonicalUrl,
  getClubPagePath,
  SITE_NAME,
  SITE_URL,
  type TJsonLd,
  type TPageMetaOverride,
} from '@/constants/seo';
import type { TClubDetail } from '@/types/club/TClub';

const DESCRIPTION_MAX_LENGTH = 155;

// 줄바꿈·연속 공백을 한 칸으로 줄이고 길면 말줄임한다.
const compact = (text: string) => text.replace(/\s+/g, ' ').trim();
const truncate = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`);

// 사진 주소는 서버 상대 주소(/api/clubs/images/...)일 수 있어 사이트 기준 절대 주소로 바꾼다.
const absoluteUrl = (url: string) => (url.startsWith('/') ? `${SITE_URL}${url}` : url);

export const buildClubTitle = (club: Pick<TClubDetail, 'name' | 'affiliation'>) =>
  `${compact(club.name)} - ${CLUB_AFFILIATION_LABELS[club.affiliation]} 동국대 안전한 동아리 모집 | ${SITE_NAME}`;

export const buildClubDescription = (club: TClubDetail) =>
  truncate(`동국대생이 검증한 안전한 동아리 쇼핑. ${compact(club.description)}`, DESCRIPTION_MAX_LENGTH);

// 대표 사진(없으면 첫 사진)의 절대 주소. 사진이 없으면 null.
export const getClubImageUrl = (club: Pick<TClubDetail, 'images' | 'representativeImageId'>) => {
  const representative = club.images.find((image) => image.id === club.representativeImageId) ?? club.images[0];
  return representative ? absoluteUrl(representative.url) : null;
};

export const buildClubJsonLd = (club: TClubDetail): TJsonLd => {
  const image = getClubImageUrl(club);
  const sameAs = club.links.map((link) => link.url).filter((url) => url.startsWith('https://'));
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    'name': club.name,
    'url': getCanonicalUrl(getClubPagePath(club.id)),
    'description': truncate(compact(club.description), 300),
    ...(image ? { image } : {}),
    ...(club.foundedDate ? { foundingDate: club.foundedDate } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
};

export const buildClubPageMeta = (club: TClubDetail): TPageMetaOverride => ({
  title: buildClubTitle(club),
  description: buildClubDescription(club),
  jsonLd: [buildClubJsonLd(club)],
});

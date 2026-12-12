/** [동아리] 상세 공유 문구. 동아리 이름·동아리 쇼핑 문구와 동아리 주소(/clubs/{id})만 담는다. */
import { CLUB_TITLE_TAGLINE, getClubPagePath } from '@/constants/seo';

export const clubShareUrl = (clubId: number, origin: string) => new URL(getClubPagePath(clubId), origin).href;

export const clubShareText = (clubName: string, url: string) =>
  [`🛍️ ${clubName.replace(/\s+/g, ' ').trim()} - ${CLUB_TITLE_TAGLINE}`, `🔗 ${url}`].join('\n');

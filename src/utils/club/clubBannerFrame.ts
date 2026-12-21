/**
 * [동아리] 배너 틀 모양
 * 목록 캐러셀(responsive)과 관리자 미리보기(desktop·mobile 고정)가 같은 높이·여백·배경을 쓰도록 모은다.
 */
import type { CSSProperties } from 'react';

import type { TClubBanner } from '@/types/club/TClub';

export type TBannerLayout = 'responsive' | 'desktop' | 'mobile';

// 배너를 받는 동안 같은 높이로 자리를 잡아 두는 뼈대도 이 값을 쓴다.
export const BANNER_HEIGHT_CLASS = 'h-44 sm:h-52 lg:h-64';

const FRAME_CLASS: Record<TBannerLayout, string> = {
  responsive: `${BANNER_HEIGHT_CLASS} px-6 lg:px-14`,
  desktop: 'h-64 px-14',
  mobile: 'h-44 px-6',
};

// 배너 틀(높이·좌우 여백·배경). 글자 배너만 지정한 배경을 칠한다.
export const bannerFrameClass = (layout: TBannerLayout) =>
  `relative flex w-full flex-col justify-center gap-2 overflow-hidden bg-coolgray-10 text-left text-white ${FRAME_CLASS[layout]}`;
export const bannerFrameStyle = (banner: TClubBanner): CSSProperties | undefined =>
  banner.imageUrl ? undefined : { background: banner.background ?? undefined };

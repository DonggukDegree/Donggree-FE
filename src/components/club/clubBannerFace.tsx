/**
 * [동아리] 배너 한 장의 모양
 * 목록 캐러셀(화면 폭에 따라 바뀌는 responsive)과 관리자 미리보기(PC·모바일 고정 모양)가 같은 모양을 쓴다.
 * 이미지 배너는 이미지만(모바일은 모바일 이미지, 없으면 PC 이미지), 글자 배너는 색 배경 위에 라벨·제목·설명을 그린다.
 * 미리보기가 실제와 같은 줄바꿈을 보여주도록 고정 모양의 크기·글자 크기는 responsive의 모바일·lg 값과 같게 둔다.
 */
import type { TClubBanner } from '@/types/club/TClub';
import type { TBannerLayout } from '@/utils/club/clubBannerFrame';
import { toAssetUrl } from '@/utils/club/clubImage';

const EYEBROW_CLASS: Record<TBannerLayout, string> = {
  responsive: 'text-body-xs lg:text-body-s',
  desktop: 'text-body-s',
  mobile: 'text-body-xs',
};
// 새 디자인은 공통 글자 크기가 작아서 배너만 따로 키운다.
const TITLE_CLASS: Record<TBannerLayout, string> = {
  responsive:
    'text-heading-5 lg:text-heading-2 redesign:text-[24px] redesign:leading-8 redesign:font-[700] lg:redesign:text-[36px] lg:redesign:leading-11.5',
  desktop: 'text-heading-2 redesign:text-[36px] redesign:leading-11.5 redesign:font-[700]',
  mobile: 'text-heading-5 redesign:text-[24px] redesign:leading-8 redesign:font-[700]',
};
const DESCRIPTION_CLASS: Record<TBannerLayout, string> = {
  responsive:
    'text-body-xs lg:text-body-m redesign:text-[14px] redesign:leading-5 lg:redesign:text-[18px] lg:redesign:leading-7',
  desktop: 'text-body-m redesign:text-[18px] redesign:leading-7',
  mobile: 'text-body-xs redesign:text-[14px] redesign:leading-5',
};

export default function ClubBannerFace({ banner, layout }: { banner: TClubBanner; layout: TBannerLayout }) {
  if (banner.imageUrl) {
    if (layout === 'responsive')
      return (
        <picture className="absolute inset-0">
          {banner.mobileImageUrl && <source media="(max-width: 639px)" srcSet={toAssetUrl(banner.mobileImageUrl)} />}
          <img src={toAssetUrl(banner.imageUrl)} alt={banner.title} className="h-full w-full object-cover" />
        </picture>
      );
    const src = layout === 'mobile' ? banner.mobileImageUrl || banner.imageUrl : banner.imageUrl;
    return <img src={toAssetUrl(src)} alt={banner.title} className="absolute inset-0 h-full w-full object-cover" />;
  }
  return (
    <>
      {banner.eyebrow && (
        <span
          className={`w-fit rounded-[3px] bg-white/20 px-2 py-0.5 font-semibold tracking-wide ${EYEBROW_CLASS[layout]}`}
        >
          {banner.eyebrow}
        </span>
      )}
      <span className={`whitespace-pre-line leading-snug ${TITLE_CLASS[layout]}`}>{banner.title}</span>
      {banner.description && (
        <span className={`break-keep text-white/85 ${DESCRIPTION_CLASS[layout]}`}>{banner.description}</span>
      )}
    </>
  );
}

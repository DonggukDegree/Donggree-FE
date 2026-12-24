/**
 * [공용] 로딩 표시
 * - variant 'page'(기본): 화면 전체를 채우는 로딩. 라우트 게이트·페이지 진입 대기에 쓴다.
 * - variant 'inline'    : 화면 일부(탭 패널·카드 안)만 갱신될 때 쓰는 작은 로딩.
 * 'page'는 data-page-loading 표시를 달아, 공통 레이아웃이 로딩 중 푸터를 숨길 때 쓴다.
 * PWA에서는 글자와 원 대신 걷는 캐릭터와 점을 겹쳐 보인다(그림 주소가 없으면 기존 스피너).
 * 'page'의 캐릭터는 헤더, 푸터, 바텀바 자리에 밀리지 않도록 화면에 고정해 정중앙에 둔다.
 */
import { useLayoutEffect, useRef } from 'react';

import { HAS_PWA_CHARACTER, PAGE_ICON_URL } from '@/constants/pageIcon';

interface ILoadingProps {
  variant?: 'page' | 'inline';
}

/** 걷기와 점은 반복 길이가 달라 따로 받는다. 동작 줄이기를 켠 기기에는 정지 그림 한 장만 보인다. */
const WalkingCharacter = ({ className }: { className: string }) => (
  <span aria-hidden="true" className={`relative block ${className}`}>
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={`${PAGE_ICON_URL}/loading-still.png`} />
      <img src={`${PAGE_ICON_URL}/loading-walk.webp`} alt="" draggable={false} className="h-full w-full" />
    </picture>
    <img
      src={`${PAGE_ICON_URL}/loading-dots.webp`}
      alt=""
      draggable={false}
      className="absolute inset-0 h-full w-full motion-reduce:hidden"
    />
  </span>
);

export default function Loading({ variant = 'page' }: ILoadingProps) {
  const isPage = variant === 'page';
  const spinnerRef = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    // 인증·성적표·요약 조회로 컴포넌트가 교체돼도 문서 타임라인의 회전 위치를 이어받는다.
    for (const animation of spinnerRef.current?.getAnimations() ?? []) {
      animation.startTime = 0;
    }
  }, []);

  return (
    <div
      className={`w-full flex flex-col items-center justify-center ${isPage ? 'flex-1 gap-20' : 'gap-4 py-10'}`}
      role="status"
      aria-label="불러오는 중"
      data-page-loading={isPage || undefined}
    >
      {HAS_PWA_CHARACTER ? (
        <div className={isPage ? 'pointer-events-none fixed inset-0 flex items-center justify-center' : ''}>
          <WalkingCharacter className={isPage ? 'h-28 w-28 lg:h-36 lg:w-36' : 'h-18 w-18'} />
        </div>
      ) : (
        <>
          <svg
            ref={spinnerRef}
            className={`animate-spin ${isPage ? 'h-10 w-10 lg:h-20 lg:w-20' : 'h-6 w-6 lg:h-10 lg:w-10'}`}
            viewBox="0 0 80 80"
            fill="none"
          >
            <circle cx="40" cy="40" r="36" className="stroke-primary-30" strokeWidth="8" />
            <circle
              cx="40"
              cy="40"
              r="36"
              className="stroke-primary-60"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray="80 226"
            />
          </svg>
          <p
            className={
              isPage
                ? 'text-heading-5 lg:text-heading-2 text-primary-60'
                : 'text-body-s lg:text-body-m text-coolgray-60'
            }
          >
            {isPage ? 'Loading...' : '불러오는 중'}
          </p>
        </>
      )}
    </div>
  );
}

/**
 * [공용] 하단 푸터
 * 서비스 정보와 고객지원·개인정보처리방침·서비스 이용약관 링크를 담는다.
 */
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import Github from '@/assets/github.svg?react';
import Instagram from '@/assets/instagram.svg?react';
import { BrandLogo } from '@/components/common/brandLogo';
import { FEATURES } from '@/constants/features';
import {
  INSTAGRAM_URL,
  KAKAO_CHAT_URL,
  PRIVACY_POLICY_URL,
  READY_MESSAGE,
  SATISFACTION_SURVEY_URL,
  TERMS_OF_SERVICE_URL,
} from '@/constants/links';
import { trackEvent } from '@/utils/analytics/analytics';

// 항목별 동작 구분: 실제 페이지(link), 외부 링크(external), 미개발 안내(toast).
const NAV_ITEMS = [
  // 상단 메뉴와 같은 이름을 쓴다.
  { name: FEATURES.ROADMAP ? '학업 리포트' : '졸업 판정', type: 'link', path: '/graduation' },
  ...(FEATURES.ROADMAP ? ([{ name: '수강 로드맵', type: 'link', path: '/roadmap' }] as const) : []),
  { name: '동글맵', type: 'link', path: '/map' },
  { name: '동아리 쇼핑', type: 'link', path: '/clubs' },
  { name: '미니 게임', type: 'link', path: '/games' },
  { name: '고객지원', type: 'external', href: KAKAO_CHAT_URL },
  { name: '동그리 소개', type: 'toast' },
  { name: '만족도 조사', type: SATISFACTION_SURVEY_URL ? 'external' : 'toast', href: SATISFACTION_SURVEY_URL },
  { name: '자주 묻는 질문', type: 'link', path: '/faq' },
  { name: '개인정보처리방침', type: 'external', href: PRIVACY_POLICY_URL },
  { name: '서비스이용약관', type: 'external', href: TERMS_OF_SERVICE_URL },
] as const;

// 모든 항목이 공유하는 스타일.
const ITEM_CLASS = 'px-2 py-3 hover:text-primary-60 hover:cursor-pointer';

export default function Footer({ className = '' }: { className?: string }) {
  return (
    <footer
      className={`w-full pt-6 pb-14 px-5 lg:px-16 flex flex-col items-center gap-6 redesign:mt-auto redesign:gap-4 redesign:bg-coolgray-10 redesign:py-9 redesign:lg:px-[max(2rem,calc(50%-40rem))] ${className}`}
    >
      <div className="w-full flex items-center justify-between">
        <Link to="/">
          <BrandLogo
            className={
              FEATURES.PWA ? 'hover:cursor-pointer h-7 w-auto lg:w-auto' : 'hover:cursor-pointer w-32 lg:w-40 h-auto'
            }
          />
        </Link>
        <div className="flex items-center gap-3">
          <a href="https://github.com/DonggukDegree" target="_blank" rel="noreferrer" aria-label="GitHub">
            <Github className="w-8 h-8 redesign:w-6 redesign:h-6" aria-hidden="true" />
          </a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="동그리 공식 인스타그램">
            <Instagram className="w-8 h-8 redesign:w-6 redesign:h-6 text-coolgray-60" aria-hidden="true" />
          </a>
        </div>
      </div>
      {/*
        모바일에서는 메뉴 항목이 한 줄에 들어가지 않아 줄바꿈을 허용한다.
        간격은 gap 단축 속성 대신 gap-x/gap-y로만 쓴다. 단축과 개별 속성이 섞이면
        Tailwind에서 어느 쪽이 이길지 보장되지 않기 때문. (lg 값은 기존 gap-5와 동일)
      */}
      <div className="w-full flex flex-wrap items-center justify-center text-body-xs lg:text-button-m text-coolgray-60 gap-x-1 gap-y-1 lg:gap-x-5 lg:gap-y-5 border-t border-b border-coolgray-30 py-4 lg:py-9 redesign:-ml-2 redesign:w-auto redesign:self-start redesign:justify-start redesign:border-0 redesign:py-0 redesign:lg:gap-x-2 redesign:lg:gap-y-0 redesign:lg:text-body-s">
        {NAV_ITEMS.map((item) => {
          // 실제 페이지로 연결.
          if (item.type === 'link') {
            return (
              <Link
                key={item.name}
                to={item.path}
                className={ITEM_CLASS}
                onClick={
                  item.path === '/roadmap'
                    ? () => trackEvent('nav_click', { nav_target: 'roadmap', nav_area: 'footer' })
                    : undefined
                }
              >
                {item.name}
              </Link>
            );
          }
          // 외부 링크(고객지원 카카오 채팅).
          if (item.type === 'external') {
            return (
              <a key={item.name} href={item.href} target="_blank" rel="noreferrer" className={ITEM_CLASS}>
                {item.name}
              </a>
            );
          }
          // 미개발 기능: 토스트로 준비 중임을 안내.
          return (
            <button key={item.name} type="button" onClick={() => toast(READY_MESSAGE)} className={ITEM_CLASS}>
              {item.name}
            </button>
          );
        })}
      </div>
      <p className="text-body-xs text-coolgray-60 redesign:self-start">Copyright 2026. Donggree All rights reserved.</p>
    </footer>
  );
}

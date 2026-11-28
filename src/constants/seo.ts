/** [공통 > SEO] 미니 게임 화면의 검색 설명·키워드. 공식 게임으로 오해받지 않도록 "동그리가 만든"을 밝힌다. */
import type { TPageMeta } from '@/hooks/seo/usePageMeta';

const SITE = 'https://donggree.site';

export const FENCE_META: TPageMeta = {
  path: '/slitherlink',
  description:
    '울타리치기는 점을 이어 끊기지 않는 하나의 울타리를 완성하는 슬리더링크(Slitherlink) 논리 퍼즐이에요. 데블스플랜 유배지 게임에 나온 그 규칙을 5×5·7×7·10×10 무한 랜덤 판으로, 동그리가 만든 무료 웹 게임에서 바로 즐겨 보세요.',
  keywords: [
    '울타리치기',
    '울타리치기 게임',
    '슬리더링크',
    '슬리더 링크',
    'Slitherlink',
    '데블스플랜',
    '데블스 플랜',
    '데블스플랜 게임',
    '유배지 게임',
    '논리 퍼즐',
    '퍼즐 게임',
    '무료 웹 게임',
    '동그리',
  ],
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    'name': '울타리치기',
    'alternateName': ['슬리더링크', 'Slitherlink', '울타리치기 게임', '유배지 게임'],
    'url': `${SITE}/slitherlink`,
    'applicationCategory': 'GameApplication',
    'genre': '논리 퍼즐',
    'operatingSystem': 'Web',
    'inLanguage': 'ko',
    'isAccessibleForFree': true,
    'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'KRW' },
    'description':
      '점을 이어 하나의 울타리 고리를 만드는 슬리더링크 퍼즐. 데블스플랜 유배지 게임에 나온 규칙을 동그리가 무료 웹 게임으로 만들었어요.',
    'publisher': { '@type': 'Organization', 'name': '동그리', 'url': SITE },
  },
};

export const GAMES_META: TPageMeta = {
  path: '/games',
  description:
    '동그리 미니 게임: 매일 한 문제 추리 게임 정각원의 비밀과, 데블스플랜 유배지 게임에 나온 슬리더링크 규칙의 울타리치기를 무료로 즐겨 보세요.',
  keywords: [
    '미니 게임',
    '울타리치기',
    '슬리더링크',
    '데블스플랜',
    '유배지 게임',
    '정각원의 비밀',
    '추리 게임',
    '동그리',
  ],
};

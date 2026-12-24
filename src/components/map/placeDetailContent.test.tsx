/** [동글맵] 장소 정보의 카테고리 이모지·장소 수정/신고 칩·등록/수정일 표시 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import PlaceDetailContent from '@/components/map/placeDetailContent';
import type { TPlaceDetail } from '@/types/place/TPlace';

vi.mock('@/components/map/placeReviewSection', () => ({ default: () => <section>리뷰 영역</section> }));
const bookmarkState = vi.hoisted(() => ({ ids: [] as number[] }));
vi.mock('@/hooks/place/usePlaceBookmarks', () => ({
  useBookmarkedPlaceIds: () => bookmarkState.ids,
  useTogglePlaceBookmark: () => vi.fn(),
}));
vi.mock('@/hooks/auth/usePublicViewer', () => ({ default: () => ({ user: undefined, isGuest: false }) }));
vi.mock('@/hooks/place/usePlaceAddress', () => ({
  default: () => ({ address: '서울 중구 필동로1길 30', isLoading: false }),
}));

const place: TPlaceDetail = {
  id: 1,
  name: '동국반점',
  category: 'RESTAURANT',
  subCategory: 'CHINESE',
  latitude: 37.5585,
  longitude: 127,
  businessHours: null,
  description: null,
  menus: [],
  createdAt: '2026-11-01T12:00:00',
  updatedAt: '2026-11-02T12:00:00',
  version: 0,
  registrantNickname: '김아코',
  registrantStaff: false,
  averageRating: null,
  reviewCount: 0,
  tags: [],
};

describe('장소 정보', () => {
  it('카테고리 앞에 색 점 대신 카테고리 이모지를 표시', () => {
    const html = renderToStaticMarkup(<PlaceDetailContent place={place} onEdit={vi.fn()} onReport={vi.fn()} />);
    expect(html).toMatch(/<span aria-hidden="true">🍚<\/span>음식점 &gt; 중식/);
    expect(html).not.toContain('background:');
  });

  it('메뉴가 없어도 등록/수정일 옆에 연필 아이콘 장소 수정 칩과 사이렌 아이콘 신고 칩을 표시', () => {
    const html = renderToStaticMarkup(<PlaceDetailContent place={place} onEdit={vi.fn()} onReport={vi.fn()} />);
    expect(html).toMatch(
      /마지막 수정 [^<]*<\/p><div class="ml-auto flex items-center gap-2"><div class="group relative"><button[^>]*rounded-full[^>]*><svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg>장소 수정<\/button>/,
    );
    expect(html).toMatch(
      /<button type="button" class="[^"]*rounded-full[^"]*hover:text-alert"><svg[^>]*aria-hidden="true"[^>]*>.*<\/svg>신고<\/button>/,
    );
    expect(html).not.toContain('>메뉴</h3>');
  });

  it('수정 칩 호버·포커스 시 위쪽 꼬리 말풍선으로 정보 추가 안내', () => {
    const html = renderToStaticMarkup(<PlaceDetailContent place={place} onEdit={vi.fn()} onReport={vi.fn()} />);
    expect(html).toContain('aria-describedby="place-edit-tooltip"');
    expect(html).toMatch(/role="tooltip"[^>]*opacity-0[^>]*group-hover:opacity-100[^>]*>.*장소 정보를 추가해주세요!/);
    expect(html).toMatch(/role="tooltip" class="[^"]*left-1\/2[^"]*-translate-x-1\/2/);
    expect(html).toMatch(/-top-1 left-1\/2[^"]*-translate-x-1\/2 rotate-45/);
  });

  it('메뉴 가격은 메뉴명과 같은 진한 색으로 표시', () => {
    const html = renderToStaticMarkup(
      <PlaceDetailContent
        place={{ ...place, menus: [{ name: '짜장면', price: 7000, recommended: false }] }}
        onEdit={vi.fn()}
        onReport={vi.fn()}
      />,
    );
    expect(html).toMatch(
      /<span class="break-keep text-coolgray-90">짜장면<\/span><\/span><span class="shrink-0 text-coolgray-90">/,
    );
  });

  it('추천 메뉴는 앞으로 모아 추천 표시, 나머지는 입력 순서', () => {
    const html = renderToStaticMarkup(
      <PlaceDetailContent
        place={{
          ...place,
          menus: [
            { name: '짜장면', price: 7000, recommended: false },
            { name: '탕수육', price: null, recommended: true },
            { name: '짬뽕', price: 8000, recommended: false },
          ],
        }}
        onEdit={vi.fn()}
        onReport={vi.fn()}
      />,
    );
    expect(html.indexOf('탕수육')).toBeLessThan(html.indexOf('짜장면'));
    expect(html.indexOf('짜장면')).toBeLessThan(html.indexOf('짬뽕'));
    expect(html.match(/👍 추천/g)).toHaveLength(1);
    expect(html).toMatch(/탕수육<\/span><span class="[^"]*bg-primary-30[^"]*">👍 추천/);
  });

  it('최초 등록일 뒤에 등록자 닉네임, 탈퇴했으면 탈퇴한 회원으로 표시', () => {
    expect(renderToStaticMarkup(<PlaceDetailContent place={place} onEdit={vi.fn()} onReport={vi.fn()} />)).toMatch(
      /최초 등록 [0-9.]+ <span[^>]*>김아코<\/span> 등록 · ?\s*마지막 수정/,
    );
    expect(
      renderToStaticMarkup(
        <PlaceDetailContent place={{ ...place, registrantNickname: null }} onEdit={vi.fn()} onReport={vi.fn()} />,
      ),
    ).toMatch(/탈퇴한 회원<\/span> 등록/);
  });

  it('승인된 교직원이 등록한 장소는 등록자 닉네임 옆에 교직원 배지 표시', () => {
    expect(
      renderToStaticMarkup(<PlaceDetailContent place={place} onEdit={vi.fn()} onReport={vi.fn()} />),
    ).not.toContain('>교직원<');
    expect(
      renderToStaticMarkup(
        <PlaceDetailContent place={{ ...place, registrantStaff: true }} onEdit={vi.fn()} onReport={vi.fn()} />,
      ),
    ).toMatch(/<span class="inline-flex items-center gap-1">김아코<span[^>]*>교직원<\/span><\/span> 등록/);
  });

  it('이름 아래에 평균 별점과 리뷰 수, 리뷰가 없으면 안내를 표시하고 리뷰 영역을 붙임', () => {
    let html = renderToStaticMarkup(<PlaceDetailContent place={place} onEdit={vi.fn()} onReport={vi.fn()} />);
    expect(html).toContain('아직 리뷰가 없어요');
    expect(html).toContain('리뷰 영역');

    html = renderToStaticMarkup(
      <PlaceDetailContent
        place={{ ...place, averageRating: 4, reviewCount: 12 }}
        onEdit={vi.fn()}
        onReport={vi.fn()}
      />,
    );
    expect(html).toMatch(/★<\/span><span class="text-coolgray-90">4\.0<\/span><span>· 리뷰 12<\/span>/);
  });

  it('숨은 맛집 태그가 있으면 카테고리보다 위에 선정 배너를 두고, 여러 태그는 쉼표로 나열한다', () => {
    expect(
      renderToStaticMarkup(<PlaceDetailContent place={place} onEdit={vi.fn()} onReport={vi.fn()} />),
    ).not.toContain('aria-label="숨은 맛집"');
    const html = renderToStaticMarkup(
      <PlaceDetailContent
        place={{ ...place, tags: ['MEAL_DATE', 'SOLO_DINING'] }}
        onEdit={vi.fn()}
        onReport={vi.fn()}
      />,
    );
    expect(html).toMatch(
      /^<div[^>]*><div[^>]*><p aria-label="숨은 맛집" class="[^"]*bg-primary-30[^"]*text-primary-60">🎊 동글인 선정 동국대 <span class="whitespace-nowrap">밥약 맛집,<\/span> <span class="whitespace-nowrap">혼밥 맛집<\/span> 👑<\/p><div[^>]*><div[^>]*><p[^>]*>/,
    );
    expect(html).not.toContain('#밥약맛집');
  });

  it('카테고리·가게명 오른쪽에 흐린 회색 북마크·공유 원형 버튼, 북마크하면 아이콘과 테두리를 노랗게', () => {
    bookmarkState.ids = [];
    const idle = renderToStaticMarkup(<PlaceDetailContent place={place} onEdit={vi.fn()} onReport={vi.fn()} />);
    expect(idle).toContain('aria-label="북마크"');
    expect(idle).toContain('aria-pressed="false"');
    expect(idle).toContain('aria-label="공유하기"');
    expect(idle).toContain('text-[#a2a9b0]');
    expect(idle.indexOf('aria-label="북마크"')).toBeLessThan(idle.indexOf('aria-label="공유하기"'));

    bookmarkState.ids = [place.id];
    const saved = renderToStaticMarkup(<PlaceDetailContent place={place} onEdit={vi.fn()} onReport={vi.fn()} />);
    expect(saved).toContain('aria-label="북마크 해제"');
    expect(saved).toContain('aria-pressed="true"');
    expect(saved).toContain('border-[#f2c200] text-[#f2c200]');
    expect(saved).toContain('fill-current');
    bookmarkState.ids = [];
  });
});

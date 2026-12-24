/** [관리자 > 신고 관리 > 장소 신고] 하단 장소 목록에서 연 장소 상세의 정보·숫자·공개 화면 링크·수정 이력·신고 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AdminPlacePanel from '@/components/admin/report/adminPlacePanel';
import type { TAdminMember, TAdminPlaceDetail } from '@/types/admin/TAdminReport';

const registrant: TAdminMember = {
  memberId: 7,
  nickname: '아코',
  name: '김아코',
  studentId: '2026000001',
  collegeName: 'AI융합대학',
  departmentName: '컴퓨터공학전공',
  suspendedUntil: null,
};

const detail = (overrides: Partial<TAdminPlaceDetail> = {}): TAdminPlaceDetail => ({
  place: {
    id: 10,
    name: '동국반점',
    category: 'RESTAURANT',
    subCategory: 'CHINESE',
    status: 'VISIBLE',
    businessHours: '평일 11:00-21:00',
    description: '짜장면 맛집',
    menus: [
      { name: '짜장면', price: 7000, recommended: true },
      { name: '탕수육', price: null, recommended: false },
    ],
    tags: [],
    createdAt: '2026-11-01T10:00:00',
    infoUpdatedAt: '2026-11-12T10:00:00',
  },
  latitude: 37.558,
  longitude: 127.0002,
  registrant,
  reviewCount: 3,
  hiddenReviewCount: 1,
  averageRating: 4.5,
  pendingReportCount: 1,
  totalReportCount: 2,
  editHistories: [
    {
      historyId: 5,
      editor: { ...registrant, memberId: 8, nickname: '수정자', name: '이수정' },
      editedAt: '2026-11-12T10:00:00',
      before: { businessHours: '평일 10:00-20:00', description: '짜장면 맛집', menus: [], tags: [] },
      after: { businessHours: '평일 11:00-21:00', description: '짜장면 맛집', menus: [], tags: [] },
    },
  ],
  placeReports: [
    {
      reportId: 1,
      reason: 'INAPPROPRIATE',
      description: '광고 문구',
      status: 'PENDING',
      createdAt: '2026-11-13T10:00:00',
      processedAt: null,
      reporter: null,
      placeId: 10,
      placeName: '동국반점',
      category: 'RESTAURANT',
      placeStatus: 'VISIBLE',
      pendingCount: 1,
    },
  ],
  ...overrides,
});

const state = vi.hoisted(() => ({ result: {} as { data?: unknown; isPending: boolean; isError: boolean } }));

vi.mock('@/hooks/admin/queries/useAdminReports', () => ({ useAdminPlace: () => state.result }));
vi.mock('@/hooks/admin/useAdminConfirm', () => ({ default: () => vi.fn() }));
vi.mock('@/hooks/admin/mutations/useAdminReportActions', () => {
  const mutation = () => ({ isPending: false, mutate: vi.fn() });
  return { useAdminPlaceVisibility: mutation, useAdminRevertEdit: mutation };
});

const render = () => renderToStaticMarkup(<AdminPlacePanel placeId={10} onClose={vi.fn()} onSelectMember={vi.fn()} />);

describe('관리자 장소 상세', () => {
  beforeEach(() => {
    state.result = { data: detail(), isPending: false, isError: false };
  });

  it('이름·카테고리·상태와 공개 장소 화면 새 탭 링크, 숨김 버튼', () => {
    const html = render();
    expect(html).toContain('🍚 동국반점');
    expect(html).toContain('음식점 &gt; 중식 · 장소 #10');
    expect(html).toContain('>보임</span>');
    expect(html).toMatch(/<a href="\/map\/places\/10" target="_blank" rel="noopener noreferrer"/);
    expect(html).toContain('>장소 숨김</button>');
    expect(html).toContain('>닫기</button>');
  });

  it('리뷰·숨긴 리뷰·평균 별점·대기/전체 신고 숫자', () => {
    const html = render();
    expect(html).toMatch(/리뷰<\/dt><dd[^>]*>3개/);
    expect(html).toMatch(/숨긴 리뷰<\/dt><dd[^>]*>1개/);
    expect(html).toMatch(/평균 별점<\/dt><dd[^>]*>★ 4\.5/);
    expect(html).toMatch(/대기 신고<\/dt><dd[^>]*>1건/);
    expect(html).toMatch(/전체 신고<\/dt><dd[^>]*>2건/);
  });

  it('장소 정보(영업시간·설명·메뉴 가격·등록자·등록/수정 시각·좌표)', () => {
    const html = render();
    expect(html).toContain('평일 11:00-21:00');
    expect(html).toContain('짜장면 맛집');
    expect(html).toContain('짜장면 7,000원(추천), 탕수육 가격 변동');
    expect(html).toContain('김아코(아코) · 2026000001 · AI융합대학 컴퓨터공학전공');
    expect(html).toContain('2026.11.01 10:00');
    expect(html).toContain('2026.11.12 10:00');
    expect(html).toContain('37.558000, 127.000200');
  });

  it('수정 이력은 되돌리기만(신고가 없어 수정자 정지 없음), 신고 목록은 사유·설명', () => {
    const html = render();
    expect(html).toContain('영업시간: 평일 10:00-20:00 → 평일 11:00-21:00');
    expect(html).toContain('이 수정 되돌리기');
    expect(html).not.toContain('수정자 정지');
    expect(html).toContain('이 장소의 신고 1건');
    expect(html).toContain('· 광고 문구');
    expect(html).toContain('탈퇴한 회원');
  });

  it('숨긴 장소는 숨김 배지와 숨김 해제, 리뷰가 없으면 평균 별점 "-"', () => {
    state.result = {
      data: detail({
        place: { ...detail().place, status: 'HIDDEN' },
        averageRating: null,
        reviewCount: 0,
        hiddenReviewCount: 0,
      }),
      isPending: false,
      isError: false,
    };
    const html = render();
    expect(html).toContain('text-alert">숨김</span>');
    expect(html).toContain('>숨김 해제</button>');
    expect(html).toMatch(/평균 별점<\/dt><dd[^>]*>-</);
  });

  it('불러오는 중·실패 안내', () => {
    state.result = { data: undefined, isPending: true, isError: false };
    expect(render()).toContain('불러오는 중이에요');
    state.result = { data: undefined, isPending: false, isError: true };
    expect(render()).toContain('장소 정보를 불러오지 못했어요.');
  });
});

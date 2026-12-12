/** [동글맵] 사용 설명(첫 방문 튜토리얼·다시 보기) 모달의 첫 단계 구성·단계 목록 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';

import MapOnboardingModal from '@/components/map/mapOnboardingModal';
import { MAP_ONBOARDING_STEPS } from '@/constants/place';
import { useModalStore } from '@/stores/modalStore';

describe('MapOnboardingModal', () => {
  afterEach(() => useModalStore.getState().closeModal());

  it('첫 단계는 그림·제목·한 줄 설명·이모지 목록·진행 점 6개와 다음 버튼만 보여주고 이미지·이전 버튼은 없다', () => {
    const html = renderToStaticMarkup(<MapOnboardingModal />);

    expect(html).not.toContain('<img');
    expect(html).not.toContain('출시');
    expect(html).toContain('동글 식당');
    expect(html).toContain('동국대생이 함께 만드는 지도');
    expect(html).toContain('학교 주변 장소를 동국대생이 직접 모으고 검증해요.');
    expect(html).toContain('학교 반경 1.5km 안의 음식점·카페·술집·스터디 공간을 모았어요');
    expect(html).toContain('aria-label="6단계 중 1단계"');
    expect(html).toContain('>다음</button>');
    expect(html).not.toContain('이전');
    expect(html).not.toContain('시작하기');
  });

  it('첫 방문 튜토리얼에도 동아리 쇼핑처럼 닫기 버튼이 있다', () => {
    expect(renderToStaticMarkup(<MapOnboardingModal />)).toContain('사용 설명 닫기');
  });

  it('? 버튼으로 다시 열면 다른 모달이 있어도 다시 보기로 열리고, 닫으면 초기화된다', () => {
    useModalStore.getState().openFenceHelp();
    useModalStore.getState().replayMapOnboarding();
    expect(useModalStore.getState()).toMatchObject({ type: 'mapOnboarding', mapOnboardingReplay: true });

    useModalStore.getState().closeModal();
    useModalStore.getState().openMapOnboarding();
    expect(useModalStore.getState()).toMatchObject({ type: 'mapOnboarding', mapOnboardingReplay: false });
  });

  it('소개·칩·숨은 맛집·등록·리뷰와 수정·지도 버튼 순서로 안내한다', () => {
    expect(MAP_ONBOARDING_STEPS.map((step) => step.illustration)).toEqual([
      'intro',
      'filter',
      'hiddenGem',
      'register',
      'review',
      'controls',
    ]);
    // 진행 점 key로 쓰므로 제목이 겹치면 안 된다.
    expect(new Set(MAP_ONBOARDING_STEPS.map((step) => step.title)).size).toBe(MAP_ONBOARDING_STEPS.length);
  });
});

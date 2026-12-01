/** [동글맵] 비회원 로그인 유도 계기(15초·장소 선택·쓰기)와 회원 제외 검사 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useModalStore } from '@/stores/modalStore';
import {
  closeMapLoginPrompt,
  getMapPromptPage,
  guardGuestAction,
  MAP_LOGIN_PROMPT_DELAY_MS,
  promptMapLogin,
  scheduleMapLoginPrompt,
} from '@/utils/place/mapLoginPrompt';

const track = vi.hoisted(() => vi.fn());
vi.mock('@/utils/analytics/analytics', () => ({ trackEvent: track, createAttemptId: () => 'attempt-id-0001' }));

const prompt = (trigger: Parameters<typeof promptMapLogin>[0]) => promptMapLogin(trigger, '/map/places/3');

describe('동글맵 로그인 유도', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    track.mockClear();
    useModalStore.getState().closeModal();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('비회원은 들어오자마자가 아니라 15초가 지나야 timer로 띄움', () => {
    const cancel = scheduleMapLoginPrompt(true, prompt);
    expect(useModalStore.getState().type).toBeNull();
    vi.advanceTimersByTime(MAP_LOGIN_PROMPT_DELAY_MS - 1);
    expect(useModalStore.getState().type).toBeNull();
    vi.advanceTimersByTime(1);
    expect(useModalStore.getState()).toMatchObject({
      type: 'mapLoginPrompt',
      mapLoginPrompt: { trigger: 'timer', page: 'map_place' },
    });
    expect(track).toHaveBeenCalledWith('login_prompt_shown', { trigger: 'timer', page: 'map_place' });
    cancel();
  });

  it('회원은 시간이 지나도 띄우지 않음', () => {
    scheduleMapLoginPrompt(false, prompt);
    vi.advanceTimersByTime(MAP_LOGIN_PROMPT_DELAY_MS * 2);
    expect(useModalStore.getState().type).toBeNull();
    expect(track).not.toHaveBeenCalled();
  });

  it('15초 전에 지도를 떠나면(예약 취소) 띄우지 않음', () => {
    const cancel = scheduleMapLoginPrompt(true, prompt);
    vi.advanceTimersByTime(5_000);
    cancel();
    vi.advanceTimersByTime(MAP_LOGIN_PROMPT_DELAY_MS);
    expect(useModalStore.getState().type).toBeNull();
  });

  it('장소 선택은 시간과 무관하게 바로 띄우고, 이후 계기는 기록을 바꾸지 않음', () => {
    const cancel = scheduleMapLoginPrompt(true, prompt);
    expect(prompt('place_click')).toBe(true);
    expect(useModalStore.getState().mapLoginPrompt).toEqual({ trigger: 'place_click', page: 'map_place' });
    vi.advanceTimersByTime(MAP_LOGIN_PROMPT_DELAY_MS);
    expect(useModalStore.getState().mapLoginPrompt?.trigger).toBe('place_click');
    expect(track).toHaveBeenCalledTimes(1);
    cancel();
  });

  it('쓰기 시도: 비회원은 유도 후 중단, 회원은 그대로 진행', () => {
    expect(guardGuestAction(false, 'write', prompt)).toBe(true);
    expect(useModalStore.getState().type).toBeNull();
    expect(guardGuestAction(true, 'write', prompt)).toBe(false);
    expect(useModalStore.getState().mapLoginPrompt?.trigger).toBe('write');
  });

  it('튜토리얼 등 열린 모달을 덮고, 지도를 떠나면 닫힘', () => {
    useModalStore.getState().openMapOnboarding();
    promptMapLogin('timer', '/map');
    expect(useModalStore.getState()).toMatchObject({ type: 'mapLoginPrompt', mapLoginPrompt: { page: 'map' } });
    closeMapLoginPrompt();
    expect(useModalStore.getState()).toMatchObject({ type: null, mapLoginPrompt: null });
  });

  it('지도를 떠날 때 다른 모달은 닫지 않음', () => {
    useModalStore.getState().openStudentVerification();
    closeMapLoginPrompt();
    expect(useModalStore.getState().type).toBe('studentVerification');
  });

  it('화면 구분은 장소 주소와 지도만 나눔', () => {
    expect(getMapPromptPage('/map')).toBe('map');
    expect(getMapPromptPage('/map/places/12')).toBe('map_place');
  });
});

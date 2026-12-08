/** [공용] 비회원 로그인 유도 계기(15초·장소/동아리 선택·찜·쓰기)와 회원 제외 검사 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useModalStore } from '@/stores/modalStore';
import {
  closeLoginPrompt,
  getLoginPromptPage,
  guardGuestAction,
  LOGIN_PROMPT_DELAY_MS,
  promptLogin,
  scheduleLoginPrompt,
} from '@/utils/auth/loginPrompt';

const track = vi.hoisted(() => vi.fn());
vi.mock('@/utils/analytics/analytics', () => ({ trackEvent: track, createAttemptId: () => 'attempt-id-0001' }));

const prompt = (trigger: Parameters<typeof promptLogin>[0]) => promptLogin(trigger, '/map/places/3');

describe('비회원 로그인 유도', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    track.mockClear();
    useModalStore.getState().closeModal();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('비회원은 들어오자마자가 아니라 15초가 지나야 timer로 띄움', () => {
    const cancel = scheduleLoginPrompt(true, prompt);
    expect(useModalStore.getState().type).toBeNull();
    vi.advanceTimersByTime(LOGIN_PROMPT_DELAY_MS - 1);
    expect(useModalStore.getState().type).toBeNull();
    vi.advanceTimersByTime(1);
    expect(useModalStore.getState()).toMatchObject({
      type: 'loginPrompt',
      loginPrompt: { trigger: 'timer', page: 'map_place' },
    });
    expect(track).toHaveBeenCalledWith('login_prompt_shown', { trigger: 'timer', page: 'map_place' });
    cancel();
  });

  it('회원은 시간이 지나도 띄우지 않음', () => {
    scheduleLoginPrompt(false, prompt);
    vi.advanceTimersByTime(LOGIN_PROMPT_DELAY_MS * 2);
    expect(useModalStore.getState().type).toBeNull();
    expect(track).not.toHaveBeenCalled();
  });

  it('15초 전에 지도를 떠나면(예약 취소) 띄우지 않음', () => {
    const cancel = scheduleLoginPrompt(true, prompt);
    vi.advanceTimersByTime(5_000);
    cancel();
    vi.advanceTimersByTime(LOGIN_PROMPT_DELAY_MS);
    expect(useModalStore.getState().type).toBeNull();
  });

  it('15초에 사용 설명을 보고 있으면 덮지 않고, 설명을 닫은 뒤 띄움', () => {
    const cancel = scheduleLoginPrompt(true, prompt);
    useModalStore.getState().openClubGuide();
    vi.advanceTimersByTime(LOGIN_PROMPT_DELAY_MS);
    expect(useModalStore.getState().type).toBe('clubGuide');
    expect(track).not.toHaveBeenCalled();
    useModalStore.getState().closeModal();
    expect(useModalStore.getState().loginPrompt).toEqual({ trigger: 'timer', page: 'map_place' });
    cancel();
  });

  it('사용 설명을 보는 중에 화면을 떠나면(예약 취소) 설명을 닫아도 띄우지 않음', () => {
    const cancel = scheduleLoginPrompt(true, prompt);
    useModalStore.getState().openMapOnboarding();
    vi.advanceTimersByTime(LOGIN_PROMPT_DELAY_MS);
    cancel();
    useModalStore.getState().closeModal();
    expect(useModalStore.getState().type).toBeNull();
    expect(track).not.toHaveBeenCalled();
  });

  it('장소 선택은 시간과 무관하게 바로 띄우고, 이후 계기는 기록을 바꾸지 않음', () => {
    const cancel = scheduleLoginPrompt(true, prompt);
    expect(prompt('place_click')).toBe(true);
    expect(useModalStore.getState().loginPrompt).toEqual({ trigger: 'place_click', page: 'map_place' });
    vi.advanceTimersByTime(LOGIN_PROMPT_DELAY_MS);
    expect(useModalStore.getState().loginPrompt?.trigger).toBe('place_click');
    expect(track).toHaveBeenCalledTimes(1);
    cancel();
  });

  it('쓰기 시도: 비회원은 유도 후 중단, 회원은 그대로 진행', () => {
    expect(guardGuestAction(false, 'write', prompt)).toBe(true);
    expect(useModalStore.getState().type).toBeNull();
    expect(guardGuestAction(true, 'write', prompt)).toBe(false);
    expect(useModalStore.getState().loginPrompt?.trigger).toBe('write');
  });

  it('장소·동아리 선택 등 바로 띄우는 계기는 튜토리얼을 덮고, 지도를 떠나면 닫힘', () => {
    useModalStore.getState().openMapOnboarding();
    promptLogin('timer', '/map');
    expect(useModalStore.getState()).toMatchObject({ type: 'loginPrompt', loginPrompt: { page: 'map' } });
    closeLoginPrompt();
    expect(useModalStore.getState()).toMatchObject({ type: null, loginPrompt: null });
  });

  it('지도를 떠날 때 다른 모달은 닫지 않음', () => {
    useModalStore.getState().openStudentVerification();
    closeLoginPrompt();
    expect(useModalStore.getState().type).toBe('studentVerification');
  });

  it('화면 구분은 지도·장소 주소·동아리 쇼핑·동아리 주소를 나눔', () => {
    expect(getLoginPromptPage('/map')).toBe('map');
    expect(getLoginPromptPage('/map/places/12')).toBe('map_place');
    expect(getLoginPromptPage('/clubs')).toBe('clubs');
    expect(getLoginPromptPage('/clubs/7')).toBe('club_page');
  });

  it('동아리 선택은 바로 띄우고 동아리 주소 화면으로 기록', () => {
    expect(promptLogin('club_click', '/clubs/7')).toBe(true);
    expect(useModalStore.getState().loginPrompt).toEqual({ trigger: 'club_click', page: 'club_page' });
    expect(track).toHaveBeenCalledWith('login_prompt_shown', { trigger: 'club_click', page: 'club_page' });
  });

  it('찜 시도: 비회원은 유도 후 중단', () => {
    expect(guardGuestAction(true, 'favorite', (trigger) => promptLogin(trigger, '/clubs'))).toBe(false);
    expect(useModalStore.getState().loginPrompt).toEqual({ trigger: 'favorite', page: 'clubs' });
  });
});

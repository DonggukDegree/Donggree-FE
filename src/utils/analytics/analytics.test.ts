/** [분석 회귀] 개인정보·캠페인 키 차단과 방문별 이벤트 검증 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as AnalyticsModule from '@/utils/analytics/analytics';

let analytics: typeof AnalyticsModule;
let location: URL;
let browser: {
  dataLayer: IArguments[];
  location: URL;
  history: { pushState: ReturnType<typeof vi.fn>; replaceState: ReturnType<typeof vi.fn> };
  addEventListener: ReturnType<typeof vi.fn>;
  sessionStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
};
const events = () => browser.dataLayer.map((args) => Array.from(args)).filter((args) => args[0] === 'event');

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv('VITE_GA_ID', 'G-TEST');
  vi.stubEnv('PROD', true);
  vi.stubEnv('MODE', 'production');
  const storage = new Map<string, string>();
  location = new URL('https://donggree.site/');
  browser = {
    dataLayer: [],
    location,
    history: { pushState: vi.fn(), replaceState: vi.fn() },
    addEventListener: vi.fn(),
    sessionStorage: {
      getItem: (key) => storage.get(key) ?? null,
      removeItem: (key) => void storage.delete(key),
      setItem: (key, value) => {
        storage.set(key, value);
      },
    },
  };
  vi.stubGlobal('window', browser);
  vi.stubGlobal('document', {
    title: '동그리',
    referrer: '',
    createElement: () => ({}),
    head: { appendChild: vi.fn() },
  });
  analytics = await import('@/utils/analytics/analytics');
  analytics.initGA();
  analytics.trackPageView('/', 'first');
  analytics.syncAnalyticsIdentity('allowed', null);
});

it.each(['/privacy.html', '/terms.html'])('%s 약관 페이지 조회 및 목차 이벤트의 경로 유지', (path) => {
  location.pathname = path;
  analytics.trackPageView(path, 'legal');
  analytics.trackEvent('legal_section_click');
  analytics.trackEvent('legal_history_click');
  for (const name of ['page_view', 'legal_section_click', 'legal_history_click']) {
    expect(events().some((event) => event[1] === name && event[2].page_path === path)).toBe(true);
  }
});

describe('출시 지표', () => {
  const count = (name: string) => events().filter((event) => event[1] === name).length;
  const respond = (id: unknown) => {
    const request = browser.dataLayer
      .map((args) => Array.from(args))
      .filter((args) => args[0] === 'get')
      .at(-1);
    expect(request?.[2]).toBe('session_id');
    request?.[3](id);
  };

  it('다른 탭에서 같은 계정의 첫 진입과 서비스 이용을 이어받되 운영자 기록은 제외', async () => {
    Object.assign(browser, { localStorage: browser.sessionStorage });
    const { trackRoadmapEntry, trackRoadmapSaved } = await import('@/utils/analytics/roadmapJourney');
    analytics.syncAnalyticsIdentity('excluded', null);
    trackRoadmapEntry(7, true);
    trackRoadmapSaved(7, true, Date.now());
    expect(browser.sessionStorage.getItem('analytics.roadmap.v1.7')).toBeNull();
    analytics.syncAnalyticsIdentity('allowed', 7);
    browser.sessionStorage.setItem(
      'analytics.roadmap.v1.7',
      JSON.stringify({ entered: true, hasPlan: true, firstSave: Date.now() - 86400000 }),
    );
    browser.sessionStorage.setItem('analytics.serviceSession', '902:games');
    trackRoadmapEntry(7, false);
    trackRoadmapSaved(7, true, Date.now());
    respond(902);
    expect(count('roadmap_entry_current')).toBe(0);
    expect(count('roadmap_first_plan')).toBe(0);
    expect(count('roadmap_first_save')).toBe(0);
    expect(count('roadmap_reedit')).toBe(1);
    expect(count('multi_service_use')).toBe(1);
  });

  it('메뉴와 자동 발급은 제외하고 같은 GA 세션에서 다른 서비스를 이용하면 한 번 기록', () => {
    analytics.trackEvent('nav_click');
    analytics.trackEvent('fence_started');
    expect(browser.dataLayer.some((args) => args[0] === 'get')).toBe(false);
    analytics.trackEvent('fence_first_input');
    respond(101);
    analytics.trackEvent('mystery_guess_submitted');
    respond('101');
    analytics.trackEvent('place_select');
    respond(undefined);
    analytics.trackEvent('place_select');
    respond(102);
    expect(count('multi_service_use')).toBe(0);
    analytics.trackEvent('club_select');
    respond(102);
    analytics.trackEvent('graduation_check');
    respond(102);
    expect(count('multi_service_use')).toBe(1);
    expect(events().find((row) => row[1] === 'multi_service_use')?.[2]).not.toHaveProperty('session_id');
  });

  it('리포트와 로드맵은 한 서비스이며 계정 전환 전 콜백은 버린다', () => {
    analytics.trackEvent('graduation_check');
    respond(300);
    analytics.trackEvent('roadmap_save_success');
    respond(300);
    analytics.trackEvent('club_select');
    analytics.resetAnalyticsIdentity();
    analytics.syncAnalyticsIdentity('allowed', 8);
    respond(300);
    expect(count('multi_service_use')).toBe(0);
  });

  it('신입생 준비 안내 재방문은 첫 진입을 소진하지 않고 계획 화면은 계정별 한 번만 기록', async () => {
    const { trackRoadmapEntry } = await import('@/utils/analytics/roadmapJourney');
    analytics.syncAnalyticsIdentity('allowed', 7);
    analytics.trackEvent('roadmap_freshman_pending_view');
    analytics.trackEvent('roadmap_freshman_pending_view');
    expect(count('roadmap_freshman_pending_view')).toBe(2);
    expect(count('roadmap_entry_freshman')).toBe(0);
    trackRoadmapEntry(7, true);
    trackRoadmapEntry(7, true);
    expect(count('roadmap_entry_freshman')).toBe(1);
    expect(count('roadmap_entry_current')).toBe(0);
  });

  it('계정 확인 전 기록 보류, 신입생과 재학생의 첫 진입 및 첫 과목 저장 구분', async () => {
    const { trackRoadmapEntry, trackRoadmapSaved } = await import('@/utils/analytics/roadmapJourney');
    analytics.resetAnalyticsIdentity();
    trackRoadmapEntry(7, true);
    expect(count('roadmap_entry_freshman')).toBe(0);
    analytics.syncAnalyticsIdentity('allowed', 7);
    trackRoadmapEntry(7, false);
    trackRoadmapSaved(7, false, Date.now());
    expect(count('roadmap_first_save')).toBe(1);
    expect(count('roadmap_first_plan')).toBe(0);
    trackRoadmapSaved(7, true, Date.now());
    trackRoadmapSaved(7, true, Date.now());
    expect(count('roadmap_save_success')).toBe(3);
    expect(count('roadmap_first_save')).toBe(1);
    expect(count('roadmap_first_plan')).toBe(1);
    expect(count('roadmap_entry_freshman')).toBe(1);
    expect(count('roadmap_entry_current')).toBe(0);
    analytics.syncAnalyticsIdentity('allowed', 8);
    trackRoadmapEntry(8, false);
    trackRoadmapSaved(7, true, Date.now());
    expect(count('roadmap_entry_current')).toBe(1);
    expect(count('roadmap_save_success')).toBe(3);
    expect(events().at(-1)?.[2]).not.toHaveProperty('owner');
  });

  it('한국 자정 이후 새로 편집한 저장만 7일 내 한 번 집계하고 자동 재시도와 늦은 수정 제외', async () => {
    const { trackRoadmapSaved } = await import('@/utils/analytics/roadmapJourney');
    const first = Date.parse('2027-01-07T23:59:59+09:00');
    const clock = vi.spyOn(Date, 'now').mockReturnValue(first);
    try {
      analytics.syncAnalyticsIdentity('allowed', 7);
      trackRoadmapSaved(7, false, first);
      trackRoadmapSaved(7, false, first);
      clock.mockReturnValue(first + 2000);
      trackRoadmapSaved(7, true, first + 500);
      expect(count('roadmap_reedit')).toBe(0);
      trackRoadmapSaved(7, true, first + 1000);
      trackRoadmapSaved(7, true, first + 1800);
      analytics.syncAnalyticsIdentity('allowed', 8);
      trackRoadmapSaved(8, true, first + 1500);
      clock.mockReturnValue(first + 8 * 86400000);
      trackRoadmapSaved(8, true, Date.now());
      expect(count('roadmap_reedit')).toBe(1);
    } finally {
      clock.mockRestore();
    }
  });
});

describe('GA 발송 경계', () => {
  it('운영 점검 탭은 학생으로 로그인해도 새로고침과 콜백에서 GA 이벤트를 보내지 않음', async () => {
    const initialEvents = events().length;
    vi.resetModules();
    location.search = '?internal_test=1';
    analytics = await import('@/utils/analytics/analytics');
    analytics.initGA();
    analytics.syncAnalyticsIdentity('allowed', 31);
    analytics.trackPageView('/', 'qa-home');
    expect(browser.sessionStorage.getItem('internal_test')).toBe('1');
    expect(events()).toHaveLength(initialEvents);

    vi.resetModules();
    location.pathname = '/graduation';
    location.search = '';
    analytics = await import('@/utils/analytics/analytics');
    analytics.initGA();
    analytics.syncAnalyticsIdentity('allowed', 31);
    analytics.trackPageView('/graduation', 'qa-report');
    analytics.trackEvent('pdf_upload_failure', { status: 500 });
    expect(events()).toHaveLength(initialEvents);
  });

  it('동글맵 이벤트는 카테고리 코드만 보내고 장소명·PLACE 오류 코드 외 값은 버림', () => {
    location.pathname = '/map';
    analytics.trackEvent('place_select', { place_category: 'CAFE', place_name: '동국반점' });
    analytics.trackEvent('place_category_select', { place_category: 'UNKNOWN' });
    analytics.trackEvent('error_shown', { error_source: 'donggle_map', code: 'PLACE404_1', status: 404 });
    const sent = events();
    expect(sent.find((event) => event[1] === 'place_select')?.[2]).toMatchObject({ place_category: 'CAFE' });
    expect(sent.find((event) => event[1] === 'place_select')?.[2]).not.toHaveProperty('place_name');
    expect(sent.find((event) => event[1] === 'place_category_select')?.[2]).not.toHaveProperty('place_category');
    analytics.trackEvent('place_duplicate_shown', { duplicate_type: 'exact' });
    analytics.trackEvent('student_verification_select', { verification_method: 'school_email', email: 'x' });
    expect(events().find((event) => event[1] === 'place_duplicate_shown')?.[2]).toMatchObject({
      duplicate_type: 'exact',
    });
    expect(events().find((event) => event[1] === 'student_verification_select')?.[2]).toEqual(
      expect.objectContaining({ verification_method: 'school_email' }),
    );
    expect(events().find((event) => event[1] === 'student_verification_select')?.[2]).not.toHaveProperty('email');
    analytics.trackEvent('place_report_submit', {
      place_category: 'CAFE',
      report_reason: 'OTHER',
      description: '사장님 연락처 010',
    });
    analytics.trackEvent('place_report_start', { report_reason: 'UNKNOWN' });
    expect(events().find((event) => event[1] === 'place_report_submit')?.[2]).toMatchObject({
      place_category: 'CAFE',
      report_reason: 'OTHER',
    });
    expect(events().find((event) => event[1] === 'place_report_submit')?.[2]).not.toHaveProperty('description');
    expect(events().find((event) => event[1] === 'place_report_start')?.[2]).not.toHaveProperty('report_reason');
    analytics.trackEvent('place_review_submit', {
      place_category: 'CAFE',
      review_rating: 4,
      content: '맛있어요 맛있어요',
    });
    analytics.trackEvent('place_review_report_submit', { report_reason: 'ABUSE' });
    analytics.trackEvent('place_review_edit', { review_rating: 9 });
    expect(events().find((event) => event[1] === 'place_review_submit')?.[2]).toMatchObject({ review_rating: 4 });
    expect(events().find((event) => event[1] === 'place_review_submit')?.[2]).not.toHaveProperty('content');
    expect(events().find((event) => event[1] === 'place_review_report_submit')?.[2]).toMatchObject({
      report_reason: 'ABUSE',
    });
    expect(events().find((event) => event[1] === 'place_review_edit')?.[2]).not.toHaveProperty('review_rating');
    analytics.trackEvent('place_category_select', { place_category: 'HIDDEN_GEM' });
    analytics.trackEvent('place_sub_filter_select', { place_filter: 'SOLO_DINING' });
    expect(
      events()
        .filter((event) => event[1] === 'place_category_select')
        .at(-1)?.[2],
    ).toMatchObject({
      place_category: 'HIDDEN_GEM',
    });
    expect(events().find((event) => event[1] === 'place_sub_filter_select')?.[2]).toMatchObject({
      place_filter: 'SOLO_DINING',
    });
    expect(sent.find((event) => event[1] === 'error_shown')?.[2]).toMatchObject({
      error_source: 'donggle_map',
      code: 'PLACE404_1',
    });
  });

  it('동글맵 목록과 장소 정보 시트는 연 곳·방법·높이 코드와 순번만 보냄', () => {
    location.pathname = '/map';
    analytics.trackEvent('place_list_select', { place_category: 'CAFE', place_open_from: 'list', place_list_rank: 3 });
    analytics.trackEvent('place_detail_close', { place_sheet_method: 'close_button', place_sheet_stage: 'full' });
    analytics.trackEvent('place_list_open', { place_sheet_method: '동국반점', place_sheet_stage: 'peek' });
    analytics.trackEvent('place_select', { place_open_from: '/map/places/7', place_list_rank: 0, place_id: 7 });
    const find = (name: string) => events().find((event) => event[1] === name)?.[2];
    expect(find('place_list_select')).toMatchObject({
      place_category: 'CAFE',
      place_open_from: 'list',
      place_list_rank: 3,
    });
    expect(find('place_detail_close')).toMatchObject({
      place_sheet_method: 'close_button',
      place_sheet_stage: 'full',
    });
    ['place_sheet_method', 'place_sheet_stage'].forEach((key) =>
      expect(find('place_list_open')).not.toHaveProperty(key),
    );
    ['place_open_from', 'place_list_rank', 'place_id'].forEach((key) =>
      expect(find('place_select')).not.toHaveProperty(key),
    );
  });

  it('페이지 주소에는 utm 값만 남기고 로그인 토큰 같은 다른 쿼리는 버림', () => {
    location.pathname = '/slitherlink';
    location.search = '?utm_source=instagram&utm_campaign=fence&accessToken=secret&utm_medium=<x>';
    analytics.trackPageView('/slitherlink', 'campaign');
    const view = events().find((event) => event[1] === 'page_view' && event[2]?.page_path === '/slitherlink')?.[2];
    expect(view?.page_location).toBe('https://donggree.site/slitherlink?utm_source=instagram&utm_campaign=fence');
  });

  it('게임 지표는 크기·진행률·이탈 이유·출처만 보내고 허용 밖 값은 버림', () => {
    analytics.trackEvent('fence_abandoned', {
      fence_size: 7,
      fence_seconds: 42,
      fence_progress: 35,
      fence_reason: 'exit',
      fence_state: '0102',
    });
    analytics.trackEvent('login_success', { method: 'kakao', login_from: 'fence', login_new_member: true });
    analytics.trackEvent('onboarding_complete', { login_from: 'unknown', member_type: 'staff' });
    analytics.trackEvent('onboarding_complete', { member_type: 'admin' });
    const abandoned = events().find((event) => event[1] === 'fence_abandoned')?.[2];
    expect(abandoned).toMatchObject({ fence_size: 7, fence_seconds: 42, fence_progress: 35, fence_reason: 'exit' });
    expect(abandoned).not.toHaveProperty('fence_state');
    expect(events().find((event) => event[1] === 'login_success')?.[2]).toMatchObject({
      login_from: 'fence',
      login_new_member: true,
    });
    const onboarding = events().filter((event) => event[1] === 'onboarding_complete');
    expect(onboarding[0]?.[2]).not.toHaveProperty('login_from');
    expect(onboarding[0]?.[2]).toMatchObject({ member_type: 'staff' });
    expect(onboarding[1]?.[2]).not.toHaveProperty('member_type');
  });

  it('홈 카드별 집계에는 허용된 카드 코드만 복사', () => {
    analytics.trackEvent('home_card_click', { home_card: 'weather' });
    analytics.trackEvent('home_card_click', { home_card: 'invalid', content_id: 'invalid' });
    const [valid, invalid] = events().filter((event) => event[1] === 'home_card_click');
    expect(valid?.[2]).toMatchObject({ home_card: 'weather', content_id: 'weather' });
    expect(invalid?.[2]).not.toHaveProperty('content_id');
  });

  it('화면 모드는 정해진 값만 보냄', () => {
    analytics.trackEvent('theme_change', { theme_mode: 'dark' });
    analytics.trackEvent('theme_change', { theme_mode: 'blue' });
    const [selected, rejected] = events().filter((event) => event[1] === 'theme_change');
    expect(selected?.[2]).toMatchObject({ theme_mode: 'dark' });
    expect(rejected?.[2]).not.toHaveProperty('theme_mode');
  });

  it.each(['top', 'drawer', 'footer', 'study_tabs'])('로드맵 메뉴 선택 위치 %s 유지', (nav_area) => {
    analytics.trackEvent('nav_click', { nav_target: 'roadmap', nav_area });
    expect(events().find((event) => event[1] === 'nav_click')?.[2]).toMatchObject({ nav_target: 'roadmap', nav_area });
  });

  it('메뉴 선택은 정해진 메뉴 이름과 위치만 보냄', () => {
    analytics.trackEvent('nav_menu_open');
    analytics.trackEvent('nav_click', { nav_target: 'map', nav_area: 'drawer', nav_label: '동글맵' });
    analytics.trackEvent('nav_click', { nav_target: '/map/places/12', nav_area: 'unknown' });
    expect(events().filter((event) => event[1] === 'nav_menu_open')).toHaveLength(1);
    const [selected, rejected] = events().filter((event) => event[1] === 'nav_click');
    expect(selected?.[2]).toMatchObject({ nav_target: 'map', nav_area: 'drawer', page_path: '/' });
    expect(selected?.[2]).not.toHaveProperty('nav_label');
    expect(rejected?.[2]).not.toHaveProperty('nav_target');
    expect(rejected?.[2]).not.toHaveProperty('nav_area');
  });

  it('정각원의 비밀 소리 켜기·끄기는 참·거짓만 보냄', () => {
    analytics.trackEvent('mystery_sound_toggled', { mystery_sound_on: false });
    analytics.trackEvent('mystery_sound_toggled', { mystery_sound_on: 'off' });
    const toggled = events().filter((event) => event[1] === 'mystery_sound_toggled');
    expect(toggled[0]?.[2]).toMatchObject({ mystery_sound_on: false });
    expect(toggled[1]?.[2]).not.toHaveProperty('mystery_sound_on');
  });

  it('장소 주소는 동글맵 장소 화면으로 조회를 남기고 잘못된 장소 주소는 보내지 않음', () => {
    location.pathname = '/map/places/12';
    analytics.trackPageView('/map/places/12', 'place');
    const view = events().find((event) => event[1] === 'page_view' && event[2]?.page_path === '/map/places/12')?.[2];
    expect(view).toMatchObject({ page_name_ko: '동글맵 장소', page_title: '동글맵 장소 | 동그리' });
    location.pathname = '/map/places/abc';
    analytics.trackPageView('/map/places/abc', 'bad');
    expect(events().some((event) => event[2]?.page_path === '/map/places/abc')).toBe(false);
  });

  it('동글맵 로그인 유도는 계기·화면 종류만 보내고 허용 밖 값은 버림', () => {
    location.pathname = '/map';
    analytics.trackEvent('login_prompt_shown', { trigger: 'timer', page: 'map', place_name: '동국반점' });
    analytics.trackEvent('login_prompt_clicked', { trigger: 'scroll', page: '/map/places/1' });
    analytics.trackEvent('login_success', { method: 'kakao', login_from: 'map' });
    const shown = events().find((event) => event[1] === 'login_prompt_shown')?.[2];
    expect(shown).toMatchObject({ trigger: 'timer', page: 'map' });
    expect(shown).not.toHaveProperty('place_name');
    const clicked = events().find((event) => event[1] === 'login_prompt_clicked')?.[2];
    expect(clicked).not.toHaveProperty('trigger');
    expect(clicked).not.toHaveProperty('page');
    expect(events().find((event) => event[1] === 'login_success')?.[2]).toMatchObject({ login_from: 'map' });
  });

  it('동아리 쇼핑 로그인 유도는 동아리 선택·찜 계기와 clubs 화면, 로그인 출처 clubs를 보냄', () => {
    location.pathname = '/clubs';
    analytics.trackEvent('login_prompt_shown', { trigger: 'club_click', page: 'clubs', club_id: 3 });
    analytics.trackEvent('login_prompt_clicked', { trigger: 'favorite', page: 'clubs' });
    analytics.trackEvent('login_success', { method: 'kakao', login_from: 'clubs' });
    expect(events().find((event) => event[1] === 'login_prompt_shown')?.[2]).toMatchObject({
      trigger: 'club_click',
      page: 'clubs',
    });
    expect(events().find((event) => event[1] === 'login_prompt_clicked')?.[2]).toMatchObject({
      trigger: 'favorite',
      page: 'clubs',
    });
    expect(events().find((event) => event[1] === 'login_success')?.[2]).toMatchObject({ login_from: 'clubs' });
  });

  it('회원 유형은 비회원·회원·학생·교직원·승인 대기 교직원·외부인 중 하나만 사용자 속성으로 보냄', () => {
    analytics.syncAnalyticsIdentity('allowed', 3, { member_type: 'student' });
    const sets = browser.dataLayer.map((args) => Array.from(args)).filter((args) => args[0] === 'set');
    expect(sets.at(-1)?.[2]).toMatchObject({ member_type: 'student' });
    for (const memberType of ['staff', 'staff_pending', 'external'] as const) {
      analytics.syncAnalyticsIdentity('allowed', 3, { member_type: memberType });
      const current = browser.dataLayer.map((args) => Array.from(args)).filter((args) => args[0] === 'set');
      expect(current.at(-1)?.[2]).toMatchObject({ member_type: memberType });
    }
    analytics.syncAnalyticsIdentity('allowed', null, { member_type: 'admin' as never });
    const latest = browser.dataLayer.map((args) => Array.from(args)).filter((args) => args[0] === 'set');
    expect(latest.at(-1)?.[2]).toMatchObject({ member_type: null });
  });

  it('오류 위치를 error_source로 보내고 캠페인·개인정보 키는 버림', () => {
    analytics.trackEvent('error_shown', {
      error_source: 'transcript_upload',
      source: 'transcript_upload',
      medium: 'private',
      email: 'private@example.invalid',
      code: 'EMAIL429_1',
      status: 429,
    });
    const payload = events().find((event) => event[1] === 'error_shown')?.[2];
    expect(payload).toMatchObject({ error_source: 'transcript_upload', code: 'EMAIL429_1', status: 429 });
    expect(payload).not.toHaveProperty('source');
    expect(payload).not.toHaveProperty('medium');
    expect(payload).not.toHaveProperty('email');
  });

  it('동아리 이벤트는 ID·고정 코드만 보내고 동아리 오류 코드를 그대로 보존', () => {
    location.pathname = '/clubs';
    analytics.trackEvent('club_filter_select', {
      club_filter_group: 'field',
      club_filter_value: 'ACADEMIC',
      club_filter_on: true,
    });
    analytics.trackEvent('club_sort_select', { club_sort: 'UNKNOWN' });
    analytics.trackEvent('club_apply_link_click', {
      club_id: 3,
      club_link_area: 'recruitment',
      url: 'https://open.kakao.com/x',
      label: '오픈채팅',
    });
    analytics.trackEvent('club_edit_complete', { club_id: -1, club_applied: 'direct' });
    analytics.trackEvent('student_verification_shown', { verification_context: 'club' });
    analytics.trackEvent('error_shown', { error_source: 'club', code: 'CLUB409_4', status: 409 });
    const payload = (name: string) => events().find((event) => event[1] === name)?.[2];
    expect(payload('club_filter_select')).toMatchObject({
      club_filter_group: 'field',
      club_filter_value: 'ACADEMIC',
      club_filter_on: true,
    });
    expect(payload('club_sort_select')).not.toHaveProperty('club_sort');
    expect(payload('club_apply_link_click')).toMatchObject({ club_id: 3, club_link_area: 'recruitment' });
    expect(payload('club_apply_link_click')).not.toHaveProperty('url');
    expect(payload('club_apply_link_click')).not.toHaveProperty('label');
    expect(payload('club_edit_complete')).toMatchObject({ club_applied: 'direct' });
    expect(payload('club_edit_complete')).not.toHaveProperty('club_id');
    expect(payload('student_verification_shown')).toMatchObject({ verification_context: 'club' });
    expect(payload('error_shown')).toMatchObject({ error_source: 'club', code: 'CLUB409_4', status: 409 });
  });

  it('성적표 제출 이전 단계 이벤트는 한국어 라벨과 함께 보내고 파일 정보는 버림', () => {
    location.pathname = '/upload';
    analytics.trackPageView('/upload', 'upload');
    analytics.trackEvent('pdf_upload_ndrims_click');
    analytics.trackEvent('pdf_upload_guide_click');
    analytics.trackEvent('pdf_upload_picker_open', { file_name: '성적표_홍길동.pdf' });
    analytics.trackEvent('pdf_upload_picker_cancel');
    analytics.trackEvent('pdf_upload_file_selected', { file_name: '성적표_홍길동.pdf', file_size: 1024 });
    analytics.trackEvent('pdf_upload_file_remove', { file_name: '성적표_홍길동.pdf' });
    const payload = (name: string) => events().find((event) => event[1] === name)?.[2] as Record<string, unknown>;
    expect(payload('pdf_upload_ndrims_click')).toMatchObject({
      event_label_ko: '성적표 업로드 화면 nDRIMS 바로가기 클릭',
    });
    expect(payload('pdf_upload_guide_click')).toMatchObject({
      event_label_ko: '성적표 업로드 화면 다운로드 방법 보기 클릭',
    });
    expect(payload('pdf_upload_picker_open')).toMatchObject({ event_label_ko: '성적표 파일 선택창 열기' });
    expect(payload('pdf_upload_picker_cancel')).toMatchObject({ event_label_ko: '성적표 파일 선택 취소' });
    expect(payload('pdf_upload_file_selected')).toMatchObject({ event_label_ko: '성적표 PDF 파일 선택 완료' });
    expect(payload('pdf_upload_file_remove')).toMatchObject({ event_label_ko: '성적표 선택한 파일 삭제' });
    expect(payload('pdf_upload_file_remove')).not.toHaveProperty('file_name');
    expect(payload('pdf_upload_picker_open')).not.toHaveProperty('file_name');
    expect(payload('pdf_upload_file_selected')).not.toHaveProperty('file_name');
    expect(payload('pdf_upload_file_selected')).not.toHaveProperty('file_size');
  });

  it('검증 차단 단계·이유와 판정 불가 사유는 정해진 코드만 보냄', () => {
    location.pathname = '/upload';
    analytics.trackPageView('/upload', 'upload');
    analytics.trackEvent('error_shown', {
      error_source: 'transcript_upload',
      code: 'INVALID_PDF',
      status: 0,
      pdf_check_stage: 'submit',
      pdf_invalid_reason: 'empty_file',
    });
    analytics.trackEvent('error_shown', {
      error_source: 'transcript_upload',
      code: 'INVALID_PDF',
      status: 0,
      pdf_check_stage: 'upload',
      pdf_invalid_reason: '성적표_홍길동.pdf',
    });
    location.pathname = '/graduation';
    analytics.trackPageView('/graduation', 'graduation');
    analytics.trackEvent('error_shown', {
      error_source: 'graduation',
      code: 'GRADUATION404_2',
      status: 404,
      report_block_reason: 'department_unresolved',
    });
    analytics.trackEvent('error_shown', {
      error_source: 'graduation',
      code: 'GRADUATION404_2',
      status: 404,
      report_block_reason: '컴퓨터공학과',
    });
    const shown = events()
      .filter((event) => event[1] === 'error_shown')
      .map((event) => event[2] as Record<string, unknown>);
    expect(shown[0]).toMatchObject({ pdf_check_stage: 'submit', pdf_invalid_reason: 'empty_file' });
    expect(shown[1]).not.toHaveProperty('pdf_check_stage');
    expect(shown[1]).not.toHaveProperty('pdf_invalid_reason');
    expect(shown[2]).toMatchObject({ code: 'GRADUATION404_2', report_block_reason: 'department_unresolved' });
    expect(shown[3]).not.toHaveProperty('report_block_reason');
  });

  it('모든 이벤트에 한국어 라벨이 있고 기존 성적표 이벤트 이름과 라벨을 유지함', async () => {
    const { EVENT_NAMES } = await import('@/constants/analytics');
    for (const [name, label] of Object.entries(EVENT_NAMES)) {
      expect(label, name).toMatch(/\S/);
    }
    expect(EVENT_NAMES).toMatchObject({
      pdf_upload_start: '성적표 제출 시작',
      pdf_upload: '성적표 처리·저장 성공',
      pdf_upload_failure: '성적표 제출·처리 실패',
      graduation_report_complete: '졸업 리포트 하단 노출',
      pdf_upload_picker_open: '성적표 파일 선택창 열기',
      pdf_upload_picker_cancel: '성적표 파일 선택 취소',
      pdf_upload_file_selected: '성적표 PDF 파일 선택 완료',
    });
  });

  it('웹 성능은 등록된 화면 키와 0~60000 정수만 보내고 그 밖의 값은 버림', () => {
    analytics.trackEvent('web_vital_lcp', {
      vital_page: '/map/places/:placeId',
      metric_value: 2500,
      lcp_ttfb: 310,
      lcp_render_delay: 550,
      lcp_target: 'h1#home-title',
    });
    analytics.trackEvent('web_vital_cls', { vital_page: '/map/places/12', metric_value: 0.59 });
    analytics.trackEvent('web_vital_inp', { vital_page: '/', metric_value: 60001 });
    analytics.trackEvent('web_vital_fcp', { vital_page: '/admin/clubs', metric_value: 900 });
    const sent = events();
    expect(sent.find((event) => event[1] === 'web_vital_lcp')?.[2]).toMatchObject({
      vital_page: '/map/places/:placeId',
      metric_value: 2500,
      lcp_ttfb: 310,
      lcp_render_delay: 550,
      event_label_ko: '웹 성능 LCP(가장 큰 요소 표시)',
    });
    expect(sent.find((event) => event[1] === 'web_vital_lcp')?.[2]).not.toHaveProperty('lcp_target');
    expect(sent.find((event) => event[1] === 'web_vital_cls')?.[2]).not.toHaveProperty('vital_page');
    expect(sent.find((event) => event[1] === 'web_vital_cls')?.[2]).not.toHaveProperty('metric_value');
    expect(sent.find((event) => event[1] === 'web_vital_inp')?.[2]).not.toHaveProperty('metric_value');
    expect(sent.find((event) => event[1] === 'web_vital_fcp')?.[2]).not.toHaveProperty('vital_page');
  });

  it('화면 밀림은 등록된 화면 키와 태그·스타일 이름만 보내고 문구나 주소가 섞인 값은 버림', () => {
    const cls = () => events().filter((event) => event[1] === 'web_vital_cls');
    analytics.trackEvent('web_vital_cls', {
      shift_page: '/graduation',
      shift_target: 'div.mx-auto>footer.w-full',
      shift_count: 2,
    });
    analytics.trackEvent('web_vital_cls', {
      shift_page: '/admin/clubs',
      shift_target: 'p#name>홍길동 2020111111',
      shift_count: 1.5,
    });
    expect(cls()[0]?.[2]).toMatchObject({
      shift_page: '/graduation',
      shift_target: 'div.mx-auto>footer.w-full',
      shift_count: 2,
    });
    for (const key of ['shift_page', 'shift_target', 'shift_count']) expect(cls()[1]?.[2]).not.toHaveProperty(key);
  });

  it('F 확인 개수와 시작 위치·안내 사유를 보존하고 잘못된 값은 버림', () => {
    analytics.trackEvent('transcript_notice_shown', { grade_review_count: 2, notice_reason: 'both', credit_gap: 3 });
    analytics.trackEvent('start_click', { placement: 'hero' });
    analytics.trackEvent('start_click', { placement: 'private@example.invalid', grade_review_count: -1 });
    expect(events().find((event) => event[1] === 'transcript_notice_shown')?.[2]).toMatchObject({
      grade_review_count: 2,
      notice_reason: 'both',
      credit_gap: 3,
    });
    expect(events().filter((event) => event[1] === 'start_click')[0]?.[2]).toMatchObject({ placement: 'hero' });
    expect(events().at(-1)?.[2]).not.toHaveProperty('placement');
    expect(events().at(-1)?.[2]).not.toHaveProperty('grade_review_count');
  });

  it('동일 방문의 반복은 합치고 뒤로가기로 돌아온 화면은 다시 기록함', () => {
    analytics.trackPageView('/', 'first');
    location.pathname = '/login';
    analytics.trackPageView('/login', 'login');
    location.pathname = '/';
    analytics.trackPageView('/', 'first');
    expect(
      events()
        .filter((event) => event[1] === 'page_view')
        .map((event) => (event[2] as Record<string, unknown>).page_path),
    ).toEqual(['/', '/login', '/']);
    expect(document.title).toBe('홈 | 동그리');
  });

  it('관리자와 동의 철회 후 이벤트를 수집하지 않음', () => {
    const before = events().length;
    analytics.syncAnalyticsIdentity('excluded', null);
    analytics.trackEvent('start_click');
    analytics.setAnalyticsConsent(false);
    analytics.syncAnalyticsIdentity('allowed', null);
    analytics.trackEvent('start_click');
    expect(events()).toHaveLength(before);
  });
});

describe('운영자 기기 제외', () => {
  const fakeStorage = () => {
    const values = new Map<string, string>();
    return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
      removeItem: (key: string) => void values.delete(key),
    };
  };
  const reload = async (search: string) => {
    vi.resetModules();
    location.search = search;
    analytics = await import('@/utils/analytics/analytics');
    analytics.initGA();
  };

  it('관리자로 로그인한 기기는 로그아웃 후 일반 방문도 보내지 않음', () => {
    Object.assign(browser, { localStorage: fakeStorage() });
    analytics.markOperatorDevice();
    const before = events().length;
    analytics.syncAnalyticsIdentity('allowed', null, { member_type: 'guest' });
    analytics.trackEvent('start_click');
    expect(events()).toHaveLength(before);
    expect(analytics.isOperatorDevice()).toBe(true);
  });

  it('주소 표시로 운영자 기기를 지정하고 해제함', async () => {
    Object.assign(browser, { localStorage: fakeStorage() });
    await reload('?donggree_analytics=operator');
    analytics.syncAnalyticsIdentity('allowed', null);
    analytics.trackEvent('start_click');
    expect(events().filter((event) => event[1] === 'start_click')).toHaveLength(0);

    await reload('?donggree_analytics=reset');
    analytics.syncAnalyticsIdentity('allowed', null);
    analytics.trackEvent('start_click');
    expect(analytics.isOperatorDevice()).toBe(false);
    expect(events().filter((event) => event[1] === 'start_click')).toHaveLength(1);
  });

  it('저장소를 쓸 수 없으면 일반 방문으로 둠', () => {
    expect(analytics.isOperatorDevice()).toBe(false);
  });
});

describe('어워즈와 만다라트 동시 공개', () => {
  it('공유 캠페인과 선택, 첫 출력, 반복 요청을 구분하고 자유 입력은 버린다', async () => {
    vi.stubEnv('VITE_FEATURE_AWARDS', 'true');
    vi.stubEnv('VITE_FEATURE_MANDALART', 'true');
    vi.resetModules();
    try {
      const ga = await import('@/utils/analytics/analytics');
      const { invitationUrl } = await import('@/utils/share/campaign');
      const { recordStyle, styleParams } = await import('@/utils/mandalart/tracking');
      const { createExample } = await import('@/utils/mandalart/plan');
      const { fontKeys } = await import('@/constants/mandalart');
      const { fonts } = await import('@/utils/mandalart/fonts');
      expect(fonts.map((f) => f.key)).toEqual(fontKeys);
      ga.initGA();
      ga.syncAnalyticsIdentity('allowed', null);
      const hits = (name: string) =>
        events()
          .filter((e) => e[1] === name)
          .map((e) => e[2]);
      location.href = invitationUrl(location.origin + '/login?code=hidden#secret', 'awards', 'link');
      ga.trackPageView('/awards', 'a');
      expect(hits('awards_share_visit')).toMatchObject([{ method: 'link' }]);
      location.pathname = '/mandalart';
      ga.trackPageView('/mandalart', 'wrong');
      expect(hits('mandalart_share_visit')).toHaveLength(0);
      location.href = invitationUrl(location.origin, 'mandalart', 'sns');
      ga.trackPageView('/mandalart', 'b');
      ga.trackPageView('/mandalart', 'b');
      expect(hits('mandalart_share_visit')).toMatchObject([{ method: 'sns' }]);
      const plan = createExample(3);
      ga.trackEvent('mandalart_theme_click', { theme: 'hidden', font: 'secret' });
      ga.trackEvent('mandalart_font_click', styleParams(plan));
      recordStyle(plan, 'view');
      recordStyle(plan, 'share');
      recordStyle(plan, 'share');
      recordStyle(createExample(4), 'download');
      expect(hits('mandalart_style_used')).toMatchObject([{ content_id: 'green', content_type: 'round' }]);
      expect(hits('mandalart_theme_view')).toHaveLength(2);
      expect(hits('mandalart_theme_share')).toHaveLength(1);
      expect(hits('mandalart_theme_download')).toHaveLength(1);
      ga.trackEvent('error_shown', { error_source: 'mandalart', code: 'MANDALART_FONT', message: 'secret' });
      expect(hits('error_shown')).toMatchObject([{ content_type: 'mandalart', content_id: 'MANDALART_FONT' }]);
      expect(JSON.stringify(events())).not.toMatch(/hidden|secret/);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
  it('화면마다 조회는 한 번, 제목은 탭과 동일하고 사용자 입력은 보내지 않는다', async () => {
    vi.stubEnv('VITE_FEATURE_AWARDS', 'true');
    vi.stubEnv('VITE_FEATURE_MANDALART', 'true');
    vi.resetModules();
    try {
      const ga = await import('@/utils/analytics/analytics');
      ga.initGA();
      ga.syncAnalyticsIdentity('allowed', null);
      let referrer = '';
      for (const [path, title, event] of [
        ['/awards', '2026 올해의 어워즈 - 내가 고른 여섯 장으로 여는 연말 시상식 | 동그리', 'awards_completed'],
        ['/mandalart', '2027 나의 만다라트 - 여덟 가지 목표로 그려보는 나의 새해 | 동그리', 'mandalart_complete'],
        ['/my-page/mandalart', '나의 2027 만다라트 | 동그리', 'mandalart_check'],
      ] as const) {
        location.pathname = path;
        location.search = '?resume=1&goal=private-input';
        ga.trackPageView(path, path);
        ga.trackPageView(path, path);
        expect(document.title).toBe(title);
        ga.trackOncePerVisit(event, { goal: 'private-input', file_name: 'photo-private.png' });
        ga.trackOncePerVisit(event);
        for (const key of ['page_view', event]) {
          const hits = events().filter((e) => e[1] === key && e[2]?.page_path === path);
          expect(hits).toHaveLength(1);
          expect(hits[0]?.[2]).toMatchObject({
            page_title: title,
            page_location: 'https://donggree.site' + path,
            page_referrer: referrer,
          });
        }
        referrer = 'https://donggree.site' + path;
      }
      ga.resetAnalyticsIdentity();
      ga.syncAnalyticsIdentity('allowed', null);
      location.pathname = '/awards';
      ga.trackPageView('/awards', 'new-session');
      expect(
        events()
          .filter((e) => e[1] === 'page_view')
          .at(-1)?.[2].page_referrer,
      ).toBe('');
      expect(JSON.stringify(events())).not.toMatch(/private-input|photo-private/);
      expect(events().filter((e) => e[1] === 'awards_next_page')).toHaveLength(1);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});

describe('어워즈 유입과 사용', () => {
  const visit = (path: string) => {
    location.pathname = path;
    analytics.trackPageView(path, path);
  };
  const last = (name: string) =>
    events()
      .filter((e) => e[1] === name)
      .at(-1)?.[2];
  const attempt = { attempt_id: 'awards-test-1234' };

  beforeEach(async () => {
    vi.stubEnv('VITE_FEATURE_AWARDS', 'true');
    vi.resetModules();
    analytics = await import('@/utils/analytics/analytics');
    analytics.initGA();
    analytics.syncAnalyticsIdentity('allowed', null);
    visit('/awards');
  });

  it('선택된 칩의 분류와 공유 버튼만 허용하고 입력값과 파일명은 버린다', () => {
    analytics.trackEvent('awards_chip_used', { award_chip: '꿀템', method: 'custom', file_name: 'secret.png' });
    expect(last('awards_chip_used')).toMatchObject({ content_id: '꿀템', content_type: '직장', method: 'custom' });
    for (const name of ['수업', '성적']) {
      analytics.trackEvent('awards_chip_click', { award_chip: name });
      expect(last('awards_chip_click')).toMatchObject({ content_id: name, content_type: '학교' });
    }
    analytics.trackEvent('awards_chip_click', {
      award_chip: 'secret.png',
      content_id: 'secret.png',
      content_type: 'secret.png',
    });
    expect(last('awards_chip_click')).not.toHaveProperty('content_id');
    expect(last('awards_chip_click')).not.toHaveProperty('content_type');
    for (const method of ['kakao', 'instagram', 'twitter', 'more', 'sns', 'link']) {
      analytics.trackEvent('awards_share_click', { method });
      expect(last('awards_share_click')).toMatchObject({ method });
    }
    analytics.trackEvent('awards_share_click', { method: 'secret.png' });
    expect(JSON.stringify(events())).not.toContain('secret.png');
    analytics.trackEvent('login_click', { method: 'instagram' });
    expect(last('login_click')).not.toHaveProperty('method');
  });

  it('바로 로그인한 경우에 한해 직접 유입을 표시하고 동일한 시도와 온보딩만 연결한다', async () => {
    visit('/login');
    visit('/login');
    expect(last('page_view')).toMatchObject({ content_group: 'awards_direct' });
    analytics.trackEvent('login_click', attempt);
    expect(last('login_click')).toMatchObject({ content_group: 'awards_direct' });
    vi.resetModules();
    analytics = await import('@/utils/analytics/analytics');
    analytics.initGA();
    analytics.markCallbackSanitized();
    visit('/login/callback');
    analytics.syncAnalyticsIdentity('allowed', 12);
    analytics.trackEvent('login_success', { attempt_id: 'unrelated-test' });
    expect(last('login_success')).not.toHaveProperty('content_group');
    analytics.trackEvent('login_success', { ...attempt, login_new_member: true });
    expect(last('login_success')).toMatchObject({ content_group: 'awards_direct' });
    visit('/onboarding');
    analytics.trackEvent('onboarding_complete');
    expect(last('onboarding_complete')).toMatchObject({ content_group: 'awards_direct' });
    analytics.trackEvent('onboarding_complete');
    expect(last('onboarding_complete')).not.toHaveProperty('content_group');
    expect(events().filter((e) => e[1] === 'awards_next_page')).toHaveLength(1);
  });

  it('경유한 첫 화면과 로그인 경로를 구분하고 동글맵에서 시작한 로그인 출처를 보존한다', () => {
    visit('/map');
    visit('/login');
    expect(last('awards_next_page')).toMatchObject({ page_path: '/map' });
    analytics.trackEvent('login_click', attempt);
    analytics.trackEvent('login_failure', attempt);
    expect(last('login_failure')).toMatchObject({ content_group: 'awards_via_page' });
    analytics.trackEvent('login_click', attempt);
    analytics.trackEvent('login_success', { ...attempt, login_from: 'map' });
    expect(last('login_success')).toMatchObject({ content_group: 'awards_via_page', login_from: 'map' });
    analytics.trackEvent('login_click', attempt);
    expect(last('login_click')).not.toHaveProperty('content_group');
  });

  it('30분이 지난 세션이나 동의를 철회한 세션을 연결하지 않는다', () => {
    visit('/');
    const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 1801000);
    try {
      visit('/login');
      expect(last('page_view')).not.toHaveProperty('content_group');
    } finally {
      now.mockRestore();
    }
    visit('/awards');
    visit('/login');
    analytics.setAnalyticsConsent(false);
    analytics.setAnalyticsConsent(true);
    analytics.trackEvent('login_click', attempt);
    expect(last('login_click')).not.toHaveProperty('content_group');
  });
});

describe('동아리 주소 화면 이름', () => {
  it('동아리별 주소는 동아리 상세 한 화면으로 묶음', async () => {
    const { getPageKey } = await import('@/utils/analytics/analytics');
    expect(getPageKey('/clubs/12')).toBe('/clubs/:clubId');
    expect(getPageKey('/clubs')).toBe('/clubs');
    expect(getPageKey('/clubs/register')).toBe('/clubs/register');
    expect(getPageKey('/clubs/0')).toBeNull();
  });
});

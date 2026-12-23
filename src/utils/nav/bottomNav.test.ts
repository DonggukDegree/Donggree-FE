import { describe, expect, it } from 'vitest';

import { BOTTOM_TABS, findBottomTab, hasBottomBar } from '@/utils/nav/bottomNav';

const tabOf = (pathname: string) => BOTTOM_TABS[findBottomTab(pathname)]?.key;

describe('바텀바 탭 고르기', () => {
  it.each([
    ['/', 'home'],
    ['/map/places/3', 'map'],
    ['/roadmap', 'study'],
    ['/upload', 'study'],
    ['/my-page/academic-records', 'study'],
    ['/clubs/12', 'clubs'],
    ['/my-page/points', 'my'],
    ['/slitherlink', 'my'],
  ])('%s 화면은 %s 탭', (pathname, key) => expect(tabOf(pathname)).toBe(key));

  it('홈 탭은 홈에서만 선택되고, 모르는 주소는 선택된 탭이 없음', () => {
    expect(tabOf('/curriculum')).toBeUndefined();
    expect(tabOf('/mapping')).toBeUndefined();
  });

  it('관리자와 회원 정보 입력 화면에는 바텀바가 없음', () => {
    expect(hasBottomBar('/admin/faqs')).toBe(false);
    expect(hasBottomBar('/onboarding')).toBe(false);
    expect(hasBottomBar('/graduation')).toBe(true);
  });
});
